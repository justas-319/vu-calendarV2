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

async function getModuleLectures(department, moduleId, selectedWeek) {
  const week = selectedWeek.toLocaleDateString("lt-LT");
  const group = moduleGroups[department];

  const response = await fetch(
    `/api/module-lectures/${department}/${group}/${moduleId}?week=${week}`,
  );

  return await response.json();
}

function useModuleSelector(selectedWeek) {
  const [moduleFaculties, setModuleFaculties] = useState([]);
  const [selectedModuleFaculty, setSelectedModuleFaculty] = useState(null);
  const [modules, setModules] = useState([]);
  const [selectedModule, setSelectedModule] = useState(null);
  const [moduleLectures, setModuleLectures] = useState([]);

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

  // fetch the modules when the user selects a faculty
  useEffect(() => {
    async function getModules() {
      const department = selectedModuleFaculty.abbreviation;
      const response = await fetch(
        `/api/modules/${department}/${moduleGroups[department]}`,
      );
      setModules(await response.json());
    }

    setSelectedModule(null);
    setModules([]);

    if (
      selectedModuleFaculty !== null &&
      moduleGroups[selectedModuleFaculty.abbreviation]
    ) {
      getModules();
    }
  }, [selectedModuleFaculty]);

  // fetches lectures for all added modules when the selected week or modules change
  useEffect(() => {
    async function fetchLectures() {
      let allLectures = [];

      for (const module of selectedModulesArray) {
        const department = module.department;
        const moduleId = module.id;

        const lectures = await getModuleLectures(
          department,
          moduleId,
          selectedWeek,
        );

        allLectures = allLectures.concat(lectures);
      }

      setModuleLectures(allLectures);
    }

    fetchLectures();
  }, [selectedModulesArray, selectedWeek]);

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
