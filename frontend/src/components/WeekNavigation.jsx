function WeekNavigation({ selectedWeek, changeWeek }) {
  return (
    <div className="d-flex justify-content-center align-items-center gap-3 mb-2">
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm"
        onClick={() => changeWeek(-1)}
      >
        Previous
      </button>

      <span>{selectedWeek.toLocaleDateString("lt-LT")}</span>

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
