using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;

using Serilog;
using Serilog.Sinks.Grafana.Loki;

var builder = WebApplication.CreateBuilder(args);

Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .WriteTo.GrafanaLoki(
        "http://localhost:3100",
        labels: [new LokiLabel { Key = "app", Value = "vu-calendar" }]
    )
    .CreateLogger();

builder.Logging.ClearProviders();
builder.Host.UseSerilog();

// one shared instance of each closed type, e.g. Cache<string, List<Lecture>>
builder.Services.AddSingleton(typeof(Cache<,>));

// HttpClient is created and injected by the framework, configured once here
builder.Services.AddHttpClient<IVuApi, VuApi>(client =>
{
    client.BaseAddress = new Uri("https://tvarkarasciai.vu.lt");

    // Using custom User Agent to not trigger captcha
    client.DefaultRequestHeaders.Add(
        "User-Agent",
        "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0"
    );
});

builder.Services.AddOpenTelemetry()
    .WithMetrics(metrics =>
    {
        metrics.AddPrometheusExporter()
            .AddAspNetCoreInstrumentation();

        metrics.SetResourceBuilder(
            ResourceBuilder.CreateDefault().AddService("vu-calendar")
        );
    });

var app = builder.Build();

app.MapPrometheusScrapingEndpoint();

app.MapGet("/api/departments", async (IVuApi vuApi) =>
{
    List<Department> departments = await vuApi.GetDepartments();

    // filters out departments without any valid abbreviations
    return departments
        .Where(department => !string.IsNullOrWhiteSpace(department.AbbreviationLt))
        .Select(department => new
        {
            name = department.TitleLt,
            abbreviation = department.AbbreviationLt?.ToLower() == "ša" ? "sa" : department.AbbreviationLt?.ToLower()
        });
});

app.MapGet("/api/programs/{department}/{studyTypeId}", async (IVuApi vuApi, string department, int studyTypeId, int academicYearId) =>
{
    return await vuApi.GetPrograms(department, studyTypeId, academicYearId);
});

// program name is expected to use + instead of space
app.MapGet("/api/courses/{department}/{studyTypeId}/{programName}", async (IVuApi vuApi, string department, int studyTypeId, string programName, int academicYearId) =>
{
    return await vuApi.GetCourses(department, studyTypeId, programName, academicYearId);
});

// course is just a number
app.MapGet("/api/groups/{department}/{studyTypeId}/{programName}/{course}", async (IVuApi vuApi, string department, int studyTypeId, string programName, string course, int academicYearId) =>
{
    return await vuApi.GetGroups(department, studyTypeId, programName, course, academicYearId);
});

app.MapGet("/api/study-types/{department}", async (IVuApi vuApi, string department) =>
{
    return await vuApi.GetStudyTypes(department);
});

app.MapGet("/api/semesters/{department}", async (IVuApi vuApi, string department) =>
{
    return await vuApi.GetSemesters(department);
});

app.MapGet("/api/timetable/{department}/{group}", async (IVuApi vuApi, string department, string group, int semesterId, DateTime? week) =>
{
    List<Lecture> lectures = await vuApi.GetLectures(department, group, semesterId, week);

    return lectures.Select(lecture => new
    {
        lecture.Module,
        lecture.Room,
        day = lecture.Slot.Day.ToString(),
        start = lecture.Slot.Start.ToString("HH:mm"),
        end = lecture.Slot.End.ToString("HH:mm")
    });
});

// one entry per subject in a faculty's individual studies group
app.MapGet("/api/modules/{department}/{group}", async (IVuApi vuApi, string department, string group, int semesterId, DateTime? week) =>
{
    List<Lecture> lectures = await vuApi.GetLectures(department, group, semesterId, week);

    return lectures
        .GroupBy(lecture => lecture.ModuleId)
        .Select(subject => new
        {
            id = subject.Key,
            name = subject.First().Module
        })
        .OrderBy(module => module.name);
});

// every lecture of one module (all its groups and subgroups for now)
app.MapGet("/api/module-lectures/{department}/{group}/{moduleId}", async (IVuApi vuApi, string department, string group, string moduleId, int semesterId, DateTime? week) =>
{
    List<Lecture> lectures = await vuApi.GetLectures(department, group, semesterId, week);

    return lectures
        .Where(lecture => lecture.ModuleId == moduleId)
        .Order()
        .Select(lecture => new
        {
            lecture.Module,
            lecture.Room,
            day = lecture.Slot.Day.ToString(),
            start = lecture.Slot.Start.ToString("HH:mm"),
            end = lecture.Slot.End.ToString("HH:mm")
        });
});

app.Run();
