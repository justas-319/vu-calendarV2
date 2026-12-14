import Header from "./components/Header";
import Box from "./components/Box";
import Combobox from "./components/Combobox";
import Listbox from "./components/Listbox";
import Timetable from "./components/Timetable";
import useStudySelector from "./hooks/useStudySelector";
import useModuleSelector from "./hooks/useModuleSelector";
import useSemesterSelector from "./hooks/useSemesterSelector";
import { useState } from "react";

function App() {
  const [selectedWeek, setSelectedWeek] = useState(new Date());
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [selectedModuleFaculty, setSelectedModuleFaculty] = useState(null);

  // study faculty takes priority over module faculty
  const semesterFaculty = selectedFaculty ?? selectedModuleFaculty;

  const { semesters, selectedSemester, setSelectedSemester } =
    useSemesterSelector(semesterFaculty);

  const {
    faculties,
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
  } = useStudySelector(
    selectedWeek,
    selectedFaculty,
    setSelectedFaculty,
    selectedSemester,
  );

  const {
    moduleFaculties,
    modules,
    selectedModule,
    setSelectedModule,
    selectedModulesArray,
    moduleLectures,
    alreadyAdded,
    addModule,
    removeModule,
  } = useModuleSelector(
    selectedWeek,
    selectedModuleFaculty,
    setSelectedModuleFaculty,
    selectedSemester,
  );

  function changeWeek(offset) {
    const date = new Date(selectedWeek);
    const newDay = date.getDate() + offset * 7;

    date.setDate(newDay);
    setSelectedWeek(date);
  }

  function resetWeek() {
    setSelectedWeek(new Date());
  }

  function changeSemester(semester) {
    setSelectedSemester(semester);

    if (semester !== null) {
      setSelectedWeek(new Date(semester.start));
    }
  }

  return (
    <div className="container-fluid p-3">
      {/* 
      top: last updated - use it to view when the timetable was updated.
      will have a button to update it 
      
      <Header />
      */}

      <div className="row gy-3 py-3">
        {/* top left: course selector */}
        <div className="col-md-3">
          <Box>
            <h4>Study selection</h4>

            <div className="py-2">
              <Combobox
                label="Faculty"
                placeholder="Search faculty..."
                items={faculties}
                value={selectedFaculty}
                onSelect={changeFaculty}
              />

              <Listbox
                label="Study type"
                items={studyTypes}
                value={selectedStudyType}
                onChange={changeStudyType}
                placeholder="Select study type..."
              />

              <Combobox
                label="Course"
                placeholder="Search course..."
                items={courses}
                value={selectedCourse}
                onSelect={changeCourse}
              />

              {/* makes year and group be next to each other */}
              <div className="row">
                <div className="col-6">
                  <Listbox
                    label="Year"
                    items={years}
                    value={selectedYear}
                    onChange={changeYear}
                    placeholder="Select year..."
                  />
                </div>

                <div className="col-6">
                  <Listbox
                    label="Group"
                    items={groups}
                    value={selectedGroup}
                    onChange={changeGroup}
                    placeholder="Select group..."
                  />
                </div>
              </div>
            </div>
          </Box>

          {/* bottom left: module selector */}
          <div className="mt-3">
            <Box>
              <h4>Modules</h4>
              <div className="py-2">
                <Combobox
                  label="Faculty"
                  placeholder="Search faculty..."
                  items={moduleFaculties}
                  value={selectedModuleFaculty}
                  onSelect={setSelectedModuleFaculty}
                />

                <Combobox
                  label="Module"
                  placeholder="Search module..."
                  items={modules}
                  value={selectedModule}
                  onSelect={setSelectedModule}
                />

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={addModule}
                  disabled={
                    !selectedModuleFaculty || !selectedModule || alreadyAdded
                  }
                >
                  Add module
                </button>
              </div>
            </Box>
          </div>
        </div>

        {/* right: timetable */}
        <div className="col-md-9">
          <Timetable
            lectures={lectures}
            moduleLectures={moduleLectures}
            selectedWeek={selectedWeek}
            changeWeek={changeWeek}
            resetWeek={resetWeek}
            semesters={semesters}
            selectedSemester={selectedSemester}
            changeSemester={changeSemester}
          />
        </div>
      </div>

      {/* bottom: selected modules - view your modules and remove them */}
      <div className="card">
        <div className="card-body py-2 d-flex align-items-center gap-2">
          Selected modules:
          {selectedModulesArray.map((module, index) => (
            <div
              key={index}
              className="border rounded px-2 d-flex align-items-center gap-2"
            >
              {module.name}

              <button
                type="button"
                className="btn text-danger p-0 border-0"
                onClick={() => removeModule(index)}
              >
                X
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;
