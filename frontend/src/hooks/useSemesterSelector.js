import { useEffect, useState } from "react";

function findCurrentSemester(semesters) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return semesters.find((semester) => {
    const start = new Date(semester.start);
    const end = new Date(semester.end);

    return start <= today && today <= end;
  });
}

function useSemesterSelector(semesterFaculty) {
  const [semesters, setSemesters] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState(null);

  // fetches available semesters from the active faculty
  useEffect(() => {
    async function getSemesters() {
      const response = await fetch(
        `/api/semesters/${semesterFaculty.abbreviation}`,
      );

      const data = await response.json();

      setSemesters(data);

      setSelectedSemester((previous) => {
        const matchingSemester = data.find(
          (semester) => semester.name === previous?.name,
        );

        return matchingSemester ?? findCurrentSemester(data) ?? null;
      });
    }

    if (semesterFaculty !== null) {
      getSemesters();
    } else {
      setSemesters([]);
      setSelectedSemester(null);
    }
  }, [semesterFaculty]);

  return {
    semesters,
    selectedSemester,
    setSelectedSemester,
  };
}

export default useSemesterSelector;
