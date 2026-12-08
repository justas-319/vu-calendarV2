import { useEffect, useState } from "react";

function useStudySelector(
  selectedWeek,
  selectedFaculty,
  setSelectedFaculty,
  selectedSemester,
) {
  const [faculties, setFaculties] = useState([]);

  const [studyTypes, setStudyTypes] = useState([]);
  const [selectedStudyType, setSelectedStudyType] = useState(null);

  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);

  const [years, setYears] = useState([]);
  const [selectedYear, setSelectedYear] = useState(null);

  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);

  const [lectures, setLectures] = useState([]);

  function changeFaculty(faculty) {
    setSelectedFaculty(faculty);

    setSelectedStudyType(null);
    setSelectedCourse(null);
    setSelectedYear(null);
    setSelectedGroup(null);
    setStudyTypes([]);
    setCourses([]);
    setYears([]);
    setGroups([]);
    setLectures([]);
  }

  function changeStudyType(studyType) {
    setSelectedStudyType(studyType);

    setSelectedCourse(null);
    setSelectedYear(null);
    setSelectedGroup(null);
    setCourses([]);
    setYears([]);
    setGroups([]);
    setLectures([]);
  }

  function changeCourse(course) {
    setSelectedCourse(course);

    setSelectedYear(null);
    setSelectedGroup(null);
    setYears([]);
    setGroups([]);
    setLectures([]);
  }

  function changeYear(year) {
    setSelectedYear(year);

    setSelectedGroup(null);
    setGroups([]);
    setLectures([]);
  }

  function changeGroup(group) {
    setSelectedGroup(group);
    setLectures([]);
  }

  // fetch faculty options one time, when the page first loads
  useEffect(() => {
    async function getFaculties() {
      const response = await fetch("/api/departments");
      const data = await response.json();

      // use abbreviation as id for combobox items
      setFaculties(
        data.map((department) => ({
          id: department.abbreviation,
          name: department.name,
          abbreviation: department.abbreviation,
        })),
      );
    }

    getFaculties();
  }, []);

  // fetch study types when the user selects a faculty
  useEffect(() => {
    async function getStudyTypes() {
      const response = await fetch(
        `/api/study-types/${selectedFaculty.abbreviation}`,
      );
      const data = await response.json();

      setStudyTypes(data);
    }

    if (selectedFaculty !== null) {
      getStudyTypes();
    }
  }, [selectedFaculty]);

  // fetches courses when the user selects a faculty, study type and semester
  useEffect(() => {
    async function getCourses() {
      const response = await fetch(
        `/api/programs/${selectedFaculty.abbreviation}/${selectedStudyType.id}?academicYearId=${selectedSemester.academicYearId}`,
      );
      const data = await response.json();

      setCourses(
        data.map((course) => ({
          id: course,
          name: course,
        })),
      );
    }

    if (
      selectedFaculty !== null &&
      selectedStudyType !== null &&
      selectedSemester !== null
    ) {
      getCourses();
    }
  }, [selectedFaculty, selectedStudyType, selectedSemester]);

  // fetches years when the user selects a course
  useEffect(() => {
    async function getYears() {
      const response = await fetch(
        `/api/courses/${selectedFaculty.abbreviation}/${selectedStudyType.id}/${selectedCourse.name}?academicYearId=${selectedSemester.academicYearId}`,
      );
      const data = await response.json();

      setYears(
        data.map((year) => ({
          id: year,
          name: `${year}`,
        })),
      );
    }

    // we need both faculty and course to display years
    if (
      selectedFaculty !== null &&
      selectedCourse !== null &&
      selectedStudyType !== null &&
      selectedSemester !== null
    ) {
      getYears();
    }
  }, [selectedFaculty, selectedCourse, selectedStudyType, selectedSemester]);

  // fetches groups when the user selects a year
  useEffect(() => {
    async function getGroups() {
      // this only returns the first number instead of "1 Kursas", gives "1"
      const courseNumber = selectedYear.id.split(" ")[0];

      const response = await fetch(
        `/api/groups/${selectedFaculty.abbreviation}/${selectedStudyType.id}/${selectedCourse.name}/${courseNumber}?academicYearId=${selectedSemester.academicYearId}`,
      );

      const data = await response.json();

      setGroups(
        data.map((group) => ({
          id: group.url,
          // "Bakalauro nuolatine, Programu sistemos 1 Kursas 2 Grupe" -> "2 Grupe"
          name: group.name.split(" ").slice(-2).join(" "),
        })),
      );
    }

    if (
      selectedFaculty !== null &&
      selectedCourse !== null &&
      selectedYear !== null &&
      selectedStudyType !== null &&
      selectedSemester !== null
    ) {
      getGroups();
    }
  }, [
    selectedFaculty,
    selectedCourse,
    selectedYear,
    selectedStudyType,
    selectedSemester,
  ]);

  // fetches the timetable when the user selects a group
  useEffect(() => {
    async function getLectures() {
      // selectedGroup.id stores the url like /mif/groups/duomenu-mokslas-i-3k-1gr-2026/
      // this extracts "duomenu-mokslas-i-3k-1gr-2026"
      const groupIdentifier = selectedGroup.id
        .split("/")
        .filter(Boolean)
        .at(-1);

      const week = selectedWeek.toLocaleDateString("lt-LT");

      const response = await fetch(
        `/api/timetable/${selectedFaculty.abbreviation}/${groupIdentifier}?week=${week}&semesterId=${selectedSemester.id}`,
      );

      const data = await response.json();

      setLectures(data);
    }

    if (
      selectedFaculty !== null &&
      selectedCourse !== null &&
      selectedYear !== null &&
      selectedGroup !== null &&
      selectedSemester !== null
    ) {
      getLectures();
    } else {
      setLectures([]);
    }
  }, [
    selectedFaculty,
    selectedCourse,
    selectedYear,
    selectedGroup,
    selectedWeek,
    selectedSemester,
  ]);

  // give App access to the states and setters
  return {
    faculties,
    selectedFaculty,
    changeFaculty,
    studyTypes,
    selectedStudyType,
    changeStudyType,
    courses,
    selectedCourse,
    changeCourse,
    years,
    selectedYear,
    changeYear,
    groups,
    selectedGroup,
    changeGroup,
    lectures,
  };
}

export default useStudySelector;
