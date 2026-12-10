interface IVuApi
{
    Task<List<Department>> GetDepartments();

    Task<List<StudyType>> GetStudyTypes(string department);

    Task<string> GetPrograms(string department, int studyTypeId, int academicYearId);

    Task<string> GetCourses(string department, int studyTypeId, string programName, int academicYearId);

    Task<string> GetGroups(string department, int studyTypeId, string programName, string course, int academicYearId);

    Task<List<Lecture>> GetLectures(string department, string group, int semesterId, DateTime? week = null);

    Task<List<Semester>> GetSemesters(string department);
}
