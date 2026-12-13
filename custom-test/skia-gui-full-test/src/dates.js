import { DatePicker } from "@jayess/gui/calendar";
import { Hint, Label, Panel } from "./layout.js";

export function DatesPage({ state, theme }) {
  const report = (period = { start: "", end: "" }) => {
    state.dateChanges = state.dateChanges + 1;
    state.note = `Selected ${period.start} through ${period.end}`;
  };
  return <group>
    <Panel x={16} w={992} h={133} title="Typed dates and popovers">
      <Label x={14} y={43} w={216}>Date · YYYY-MM-DD</Label>
      <Label x={260} y={43} w={216}>Week · pick any day</Label>
      <Label x={506} y={43} w={216}>Month · YYYY-MM</Label>
      <Label x={752} y={43} w={216}>Year · YYYY</Label>
      <DatePicker id="date-entry" presentation="popover" x={14} y={69} w={224}
        initialMonth="2024-02-01" min="2024-01-01" max="2024-12-31" disabledDates={["2024-02-14"]}
        theme={theme} onChange={report}/>
      <DatePicker id="week-picker" mode="week" presentation="popover" x={260} y={69} w={224}
        initialMonth="2024-02-01" theme={theme} onChange={report}/>
      <DatePicker id="month-picker" mode="month" presentation="popover" x={506} y={69} w={224}
        initialMonth="2024-02-01" theme={theme} onChange={report}/>
      <DatePicker id="year-picker" mode="year" presentation="popover" x={752} y={69} w={224}
        initialMonth="2024-02-01" theme={theme} onChange={report}/>
      <Hint x={14} y={109} w={950} h={19}>Press Enter to submit, or Escape to close a popup. February 14 is disabled in the date field.</Hint>
    </Panel>
    <Panel x={16} y={145} w={319} h={393} title="Localized single date">
      <DatePicker id="localized-date" x={14} y={44} w={291} mode="date" rowHeight={29}
        initialMonth="2024-02-01" timeZone="Pacific/Auckland" theme={theme} onChange={report}
        locale={{ weekStart: 7, weekdays: ["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"] }}/>
      <Hint x={14} y={312} w={289} h={61}>Sunday starts the week here. Click the month or year heading to change the calendar view.</Hint>
    </Panel>
    <Panel x={347} y={145} w={661} h={393} title="Two-month range">
      <DatePicker id="two-month-range" x={14} y={44} w={633} mode="range" months={2} rowHeight={29}
        initialMonth="2024-02-01" min="2024-02-01" max="2024-03-31" disabledDates={["2024-03-04"]}
        theme={theme} style={{ rangeFill: "#c5e4e4", selectedFill: "#136368", selectedText: "#fff" }} onChange={report}/>
      <Hint x={14} y={312} w={631} h={64}>Start at February 29 and end on March 2. Try crossing the disabled March 4 to verify the range stays uncommitted.</Hint>
    </Panel>
  </group>;
}
