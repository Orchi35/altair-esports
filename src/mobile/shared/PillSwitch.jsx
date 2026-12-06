// A row of peer views on one pill track. The current option is marked by one lens that slides under the labels,
// as the tab bar's does. The lens comes after the buttons, so the buttons stay the track's first children.
export function PillSwitch({ label, options, value, onChange }) {
  const index = options.findIndex((option) => option.id === value);
  return (
    <div className="m-seg m-seg--pills" role="group" aria-label={label}>
      {options.map((option) => (
        <button type="button" key={option.id} aria-pressed={option.id === value} onClick={() => onChange(option.id)}>{option.label}</button>
      ))}
      {index >= 0 && <span className="m-seg-lens" aria-hidden="true" style={{ "--m-seg-index":index, "--m-seg-count":options.length }}/>}
    </div>
  );
}
