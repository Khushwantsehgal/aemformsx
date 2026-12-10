export default function decorate(block) {
  const types = ['text', 'email', 'select', 'textarea'];
  const fields = [...block.children].map((row) => {
    const [label, type, options, requirement] = row.children;
    return {
      label: label?.textContent.trim(),
      type: type?.textContent.trim().toLowerCase(),
      options: [...(options?.querySelectorAll('li') || [])]
        .map((option) => option.textContent.trim()).filter(Boolean),
      optional: requirement?.textContent.trim().toLowerCase() === 'optional',
    };
  });
  if (!fields.length || fields.some((field) => (
    !field.label || !types.includes(field.type) || (field.type === 'select' && !field.options.length)
  ))) {
    // eslint-disable-next-line no-console
    console.error('Form preview requires a label, a supported type and choices for select fields.');
    block.setAttribute('role', 'alert');
    block.textContent = 'This form preview could not be loaded. Check its authored field definitions.';
    return;
  }

  const form = document.createElement('form');
  form.autocomplete = 'off';
  form.setAttribute('aria-label', 'Interactive form preview');
  const note = document.createElement('p');
  note.textContent = 'Use made-up details. Fields marked (required) must be completed. This preview does not send or store your entries.';
  form.append(note);
  fields.forEach((field, index) => {
    const label = document.createElement('label');
    label.className = 'form-preview-field';
    const caption = document.createElement('span');
    caption.textContent = `${field.label} (${field.optional ? 'optional' : 'required'})`;
    const input = document.createElement(
      ['textarea', 'select'].includes(field.type) ? field.type : 'input',
    );
    if (input.tagName === 'INPUT') input.type = field.type;
    if (field.type === 'textarea') input.rows = 4;
    if (field.type === 'select') {
      const empty = document.createElement('option');
      empty.value = '';
      empty.textContent = 'Choose an option';
      input.append(empty);
      field.options.forEach((choice) => {
        const option = document.createElement('option');
        option.value = choice;
        option.textContent = choice;
        input.append(option);
      });
    }
    input.name = `field-${index + 1}`;
    input.required = !field.optional;
    label.append(caption, input);
    form.append(label);
  });
  const actions = document.createElement('div');
  actions.className = 'form-preview-actions';
  const confirm = document.createElement('button');
  confirm.className = 'button primary';
  confirm.type = 'submit';
  confirm.textContent = 'Preview confirmation';
  const reset = document.createElement('button');
  reset.className = 'button secondary';
  reset.type = 'reset';
  reset.textContent = 'Reset preview';
  actions.append(confirm, reset);
  const status = document.createElement('p');
  status.className = 'form-preview-status';
  status.setAttribute('role', 'status');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    status.textContent = 'Preview complete. Nothing was sent or saved. In a connected form, a confirmation would appear here.';
  });
  const clearStatus = () => { status.textContent = ''; };
  form.addEventListener('input', clearStatus);
  form.addEventListener('change', clearStatus);
  form.addEventListener('reset', clearStatus);
  form.append(actions, status);
  block.replaceChildren(form);
}
