using System.Text.Json;

using AngleSharp;

class VuApi : IVuApi
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private static readonly TimeSpan LectureLifetime = TimeSpan.FromMinutes(30);
    private static readonly TimeSpan StaticDataLifetime = TimeSpan.FromHours(24);

    private readonly HttpClient _httpClient;
    private readonly Cache<string, List<Department>> _departmentCache;
    private readonly Cache<string, List<StudyType>> _studyTypeCache;
    private readonly Cache<string, string> _textCache;
    private readonly Cache<string, List<Lecture>> _lectureCache;
    private readonly Cache<string, List<Semester>> _semesterCache;

    public VuApi(
        HttpClient httpClient,
        Cache<string, List<Department>> departmentCache,
        Cache<string, List<StudyType>> studyTypeCache,
        Cache<string, string> textCache,
        Cache<string, List<Lecture>> lectureCache,
        Cache<string, List<Semester>> semesterCache
        )
    {
        _httpClient = httpClient;
        _departmentCache = departmentCache;
        _studyTypeCache = studyTypeCache;
        _textCache = textCache;
        _lectureCache = lectureCache;
        _semesterCache = semesterCache;
    }

    private async Task<T> GetJson<T>(string url)
    {
        using var response = await _httpClient.GetAsync(url);
        response.EnsureSuccessStatusCode();

        using Stream stream = await response.Content.ReadAsStreamAsync();

        return await JsonSerializer.DeserializeAsync<T>(stream, JsonOptions) ?? throw new JsonException("VU API returned null");
    }

    public async Task<List<Department>> GetDepartments()
    {
        const string url = "api/department";

        return await _departmentCache.GetOrAdd(url, () => GetJson<List<Department>>(url), StaticDataLifetime);
    }

    public async Task<List<StudyType>> GetStudyTypes(string department)
    {
        return await _studyTypeCache.GetOrAdd(department, async () =>
        {
            using var response = await _httpClient.GetAsync(department + "/");
            response.EnsureSuccessStatusCode();

            using Stream stream = await response.Content.ReadAsStreamAsync();

            AngleSharp.IConfiguration config = AngleSharp.Configuration.Default;
            AngleSharp.IBrowsingContext context = AngleSharp.BrowsingContext.New(config);
            var document = await context.OpenAsync(req => req.Content(stream));

            List<StudyType> studyTypes = [];

            // selects all <option> fields inside #id_study_program_filter (the dropdown for study type)
            var options = document.QuerySelectorAll("#id_study_program_filter option");

            foreach (var option in options)
            {
                string? value = option.GetAttribute("value");

                // writes value to id and skips fields with empty ids (placeholder text)
                if (!int.TryParse(value, out int id))
                {
                    continue;
                }

                studyTypes.Add(new StudyType
                {
                    Id = id,
                    Name = option.TextContent.Trim()
                });
            }

            return studyTypes;
        }, StaticDataLifetime);
    }

    public async Task<string> GetPrograms(string department, int studyTypeId, int academicYearId)
    {
        string url = $"{department}/ajax_program_select_choices/{academicYearId}/?{GetStudyTypeParameter(department)}={studyTypeId}";

        return await _textCache.GetOrAdd(url, async () =>
        {
            Programs programResponse = await GetJson<Programs>(url);

            List<string> programs = new List<string>();
            programResponse.ProgramsList.RemoveAt(0);

            foreach (List<string?> item in programResponse.ProgramsList)
            {
                string? program = item[1];
                if (!string.IsNullOrWhiteSpace(program))
                {
                    programs.Add(program);
                }
            }

            return JsonSerializer.Serialize(programs);
        }, StaticDataLifetime);
    }

    public async Task<string> GetCourses(string department, int studyTypeId, string programName, int academicYearId)
    {
        string url = $"{department}/ajax_course_select_choices/{academicYearId}/?{GetStudyTypeParameter(department)}={studyTypeId}&study_program_name={programName}";

        return await _textCache.GetOrAdd(url, async () =>
        {
            Course courseResponse = await GetJson<Course>(url);

            List<string> courses = new List<string>();
            courseResponse.Courses.RemoveAt(0);

            foreach (object[]? item in courseResponse.Courses)
            {
                if (item == null)
                {
                    continue;
                }

                string? course = item[1]?.ToString();
                if (!string.IsNullOrWhiteSpace(course))
                {
                    courses.Add(course);
                }
            }

            return JsonSerializer.Serialize(courses);
        }, StaticDataLifetime);
    }

    public async Task<string> GetGroups(string department, int studyTypeId, string programName, string course, int academicYearId)
    {
        string url = $"{department}/ajax_filtered_groups/{academicYearId}/?{GetStudyTypeParameter(department)}={studyTypeId}&study_program_name={programName}&course={course}&exams=False";

        return await _textCache.GetOrAdd(url, async () =>
        {
            Groups groupResponse = await GetJson<Groups>(url);

            return JsonSerializer.Serialize(
                groupResponse.GroupsList.Select(group => new
                {
                    name = group.GroupName,
                    url = group.Url
                })
            );
        }, StaticDataLifetime);
    }

    public async Task<List<Lecture>> GetLectures(string department, string group, int semesterId, DateTime? week = null)
    {
        DateTime weekStart = StartOfWeek(week ?? DateTime.Today);
        DateTime weekEnd = weekStart.AddDays(7).AddTicks(-1);

        // the url contains the semester and week, so each combination has its own cache key
        string url = $"{department}/ajax_fullcalendar_events/{group}/group/{semesterId}/?start={weekStart.ToString("s")}&end={weekEnd.ToString("s")}";
        return await _lectureCache.GetOrAdd(url, async () =>
        {
            Events events = await GetJson<Events>(url);

            List<Lecture> lectures = [];
            AngleSharp.IConfiguration config = AngleSharp.Configuration.Default;
            AngleSharp.IBrowsingContext context = AngleSharp.BrowsingContext.New(config);
            string module = "";
            string room = "";
            foreach (Event item in events.EventsList)
            {
                var document = await context.OpenAsync(req => req.Content(item.BigTitle));

                module = document.QuerySelector("a")?.TextContent ?? item.BigTitle;
                room = "";

                var roomsHtml = document.QuerySelector("a")?.GetAttribute("data-rooms");

                if (!string.IsNullOrWhiteSpace(roomsHtml))
                {
                    var roomsDocument = await context.OpenAsync(req => req.Content(roomsHtml));
                    // remove the "Patalpos:" label to keep only the room information
                    roomsDocument.QuerySelector("strong")?.Remove();
                    room = roomsDocument.Body?.TextContent.Trim() ?? "";
                }

                TimeSlot slot = new(
                    item.Start.DayOfWeek,
                    TimeOnly.FromDateTime(item.Start),
                    TimeOnly.FromDateTime(item.End)
                );

                lectures.Add(new Lecture(module, room, slot, item.ClassName));
            }

            return lectures;
        }, LectureLifetime);
    }

    public async Task<List<Semester>> GetSemesters(string department)
    {
        return await _semesterCache.GetOrAdd(department, async () =>
        {
            using var response = await _httpClient.GetAsync(department + "/");
            response.EnsureSuccessStatusCode();

            using Stream stream = await response.Content.ReadAsStreamAsync();

            AngleSharp.IConfiguration config = AngleSharp.Configuration.Default;
            AngleSharp.IBrowsingContext context = AngleSharp.BrowsingContext.New(config);
            var document = await context.OpenAsync(req => req.Content(stream));

            List<Semester> semesters = [];

            const string url = "api/semester";
            List<Semester> semesterDates = await GetJson<List<Semester>>(url);

            // selects all forms used to switch semesters
            var forms = document.QuerySelectorAll("form[action='/setsemester/']");

            foreach (var form in forms)
            {
                var semesterInput = form.QuerySelector("input[name='semester']");
                var semesterLink = form.QuerySelector("a");

                string? value = semesterInput?.GetAttribute("value");
                string name = semesterLink?.TextContent.Trim() ?? "";

                if (string.IsNullOrWhiteSpace(value) || string.IsNullOrWhiteSpace(name))
                {
                    continue;
                }

                int id = int.Parse(value);

                string[] semesterParts = name.Split('/');
                int academicYear = int.Parse(semesterParts[0]);

                // VU academic year IDs start at 1 for 2016/2017 and increase by 1 each academic year
                // this assumes they keep doing it in the future, which they might change anytime
                const int academicYearOffset = 2015;
                int academicYearId = academicYear - academicYearOffset;

                Semester? semesterDate = semesterDates.Find(semester => semester.Id == id);

                if (semesterDate == null)
                {
                    continue;
                }

                semesters.Add(new Semester
                {
                    Id = id,
                    Name = name,
                    AcademicYearId = academicYearId,
                    Start = semesterDate.Start,
                    End = semesterDate.End
                });
            }

            return semesters;
        }, StaticDataLifetime);
    }

    private static string GetStudyTypeParameter(string department)
    {
        return department == "evaf" ? "group_order_id" : "study_type_id";
    }

    static DateTime StartOfWeek(DateTime date, DayOfWeek startOfWeek = DayOfWeek.Monday)
    {
        int diff = (7 + (date.DayOfWeek - startOfWeek)) % 7;
        return date.AddDays(-diff).Date;
    }
}
