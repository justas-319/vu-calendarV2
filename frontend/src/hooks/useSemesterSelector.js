import { useEffect, useState } from "react";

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
    }

    setSelectedSemester(null);

    if (semesterFaculty !== null) {
      getSemesters();
    } else {
      setSemesters([]);
    }
  }, [semesterFaculty]);

  return {
    semesters,
    selectedSemester,
    setSelectedSemester,
  };
}

export default useSemesterSelector;
