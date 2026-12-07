function WeekNavigation({ selectedWeek, changeWeek }) {
  return (
    <div>
      <button onClick={() => changeWeek(-1)}>Previous</button>

      <span>{selectedWeek.toLocaleDateString("lt-LT")}</span>

      <button onClick={() => changeWeek(1)}>Next</button>
    </div>
  );
}

export default WeekNavigation;
