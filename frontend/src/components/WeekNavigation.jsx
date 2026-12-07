function WeekNavigation({ selectedWeek, changeWeek, resetWeek }) {
  const weekStart = new Date(selectedWeek);
  const daysSinceMonday = (weekStart.getDay() + 6) % 7;
  const monday = weekStart.getDate() - daysSinceMonday;

  weekStart.setDate(monday);

  const weekEnd = new Date(weekStart);
  const friday = weekEnd.getDate() + 4;

  weekEnd.setDate(friday);

  return (
    <div className="d-flex justify-content-center align-items-center gap-3 mb-2">
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm"
        onClick={resetWeek}
      >
        Today
      </button>

      <button
        type="button"
        className="btn btn-outline-secondary btn-sm"
        onClick={() => changeWeek(-1)}
      >
        Previous
      </button>

      <span>
        {weekStart.toLocaleDateString("lt-LT")} -{" "}
        {weekEnd.toLocaleDateString("lt-LT")}
      </span>

      <button
        type="button"
        className="btn btn-outline-secondary btn-sm"
        onClick={() => changeWeek(1)}
      >
        Next
      </button>
    </div>
  );
}

export default WeekNavigation;
