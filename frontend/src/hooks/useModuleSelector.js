import { useEffect, useState } from "react";

const moduleGroups = {
  chgf: "individualiosios-studijos-2026-3",
  evaf: "individualios-studijos-kitoms-kryptims-2026",
  flf: "individualiuju-studiju-dalykas-modulis-2026",
  fsf: "individualiuju-studiju-dalykas-modulis-bak-tvarkar",
  ff: "",
  gmc: "individualiosios-studijos-2026-4",
  knf: "individualiuju-studiju-dalykai-modulis-2026",
  kf: "individualiosios-studijos-2026",
  mif: "individualiuju-studiju-dalykas-modulis-2026-2",
  mf: "individualios-ir-bendrosios-universitetines-stud-3",
  sa: "individualiosios-studijos-2026-2",
  tspmi: "",
  tf: "bendrieji-universitetiniu-studiju-dalykai-moduli-7",
  vm: "individualiosios-studijos-lietuviu-kalba-2026",
};

async function findModuleSemester(department, semesterName) {
  const response = await fetch(`/api/semesters/${department}`);
  const semesters = await response.json();

  return semesters.find((semester) => semester.name === semesterName) ?? null;
}

async function getModuleLectures(
  department,
  moduleId,
  selectedWeek,
  semesterId,
) {
  const week = selectedWeek.toLocaleDateString("lt-LT");
  const group = moduleGroups[department];

  const response = await fetch(
    `/api/module-lectures/${department}/${group}/${moduleId}?week=${week}&semesterId=${semesterId}`,
  );

  return await response.json();
}

function useModuleSelector(
  selectedWeek,
  selectedModuleFaculty,
  setSelectedModuleFaculty,
  selectedSemester,
) {
  const [moduleFaculties, setModuleFaculties] = useState([]);
  const [modules, setModules] = useState([]);
  const [selectedModule, setSelectedModule] = useState(null);
  const [moduleLectures, setModuleLectures] = useState([]);
  const [moduleSemester, setModuleSemester] = useState(null);

  // array of modules the user has added
  const [selectedModulesArray, setSelectedModulesArray] = useState([]);

  // checks department as well since a different faculty may have the same id
  const alreadyAdded = selectedModulesArray.some(
    (module) =>
      module.id === selectedModule?.id &&
      module.department === selectedModuleFaculty?.abbreviation,
  );

  // fetch faculty options one time, when the page first loads
  useEffect(() => {
    async function getModuleFaculties() {
      const response = await fetch("/api/departments");
      const data = await response.json();

      // use abbreviation as id for combobox items
      setModuleFaculties(
        data.map((department) => ({
          id: department.abbreviation,
          name: department.name,
          abbreviation: department.abbreviation,
        })),
      );
    }

    getModuleFaculties();
  }, []);

  // finds the same semester for the module faculty
  useEffect(() => {
    async function getModuleSemester() {
      const semester = await findModuleSemester(
        selectedModuleFaculty.abbreviation,
        selectedSemester.name,
      );

      setModuleSemester(semester);
    }

    setModuleSemester(null);

    if (selectedModuleFaculty !== null && selectedSemester !== null) {
      getModuleSemester();
    }
  }, [selectedModuleFaculty, selectedSemester]);

  // fetches modules for the selected faculty and semester
  useEffect(() => {
    async function getModules() {
      const department = selectedModuleFaculty.abbreviation;
      const response = await fetch(
        `/api/modules/${department}/${moduleGroups[department]}?semesterId=${moduleSemester.id}&week=${selectedWeek.toLocaleDateString("lt-LT")}`,
      );
      setModules(await response.json());
    }

    setSelectedModule(null);
    setModules([]);

    if (
      selectedModuleFaculty !== null &&
      moduleSemester !== null &&
      moduleGroups[selectedModuleFaculty.abbreviation]
    ) {
      getModules();
    }
  }, [selectedModuleFaculty, moduleSemester, selectedWeek]);

  // fetches lectures for all added modules
  useEffect(() => {
    async function fetchLectures() {
      let allLectures = [];

      for (const module of selectedModulesArray) {
        const department = module.department;
        const moduleId = module.id;

        const semester = await findModuleSemester(
          department,
          selectedSemester.name,
        );

        if (semester === null) {
          continue;
        }

        const lectures = await getModuleLectures(
          department,
          moduleId,
          selectedWeek,
          semester.id,
        );

        allLectures = allLectures.concat(lectures);
      }

      setModuleLectures(allLectures);
    }

    if (selectedSemester !== null) {
      fetchLectures();
    } else {
      setModuleLectures([]);
    }
  }, [selectedModulesArray, selectedWeek, selectedSemester]);

  function addModule() {
    if (!selectedModule || !selectedModuleFaculty || alreadyAdded) {
      return;
    }

    const department = selectedModuleFaculty.abbreviation;

    setSelectedModulesArray((currentArray) => {
      // checks department as well since a different faculty may have the same id
      const isDuplicate = currentArray.some(
        (module) =>
          module.id === selectedModule.id && module.department === department,
      );

      if (isDuplicate) {
        return currentArray;
      }

      return currentArray.concat({
        ...selectedModule,
        department,
      });
    });
  }

  function removeModule(indexToRemove) {
    setSelectedModulesArray((currentArray) => {
      return currentArray.filter((module, index) => index != indexToRemove);
    });
  }

  return {
    moduleFaculties,
    setModuleFaculties,
    selectedModuleFaculty,
    setSelectedModuleFaculty,
    modules,
    selectedModule,
    setSelectedModule,
    selectedModulesArray,
    moduleLectures,
    alreadyAdded,
    addModule,
    removeModule,
  };
}

export default useModuleSelector;
