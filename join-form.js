(() => {
  const form = document.querySelector('#interest-form');
  if (!form) return;

  const whatsappInvite = 'https://chat.whatsapp.com/Bmo7FS2KYAz9pWbSEB3Sj0?s=cl&p=a&iam=2';
  const status = document.querySelector('#form-status');
  const otherDetail = document.querySelector('#other-detail');
  const otherInput = document.querySelector('#other-interest');
  const interestError = form.querySelector('[data-error-for="interest"]');
  const submitButton = form.querySelector('button[type="submit"]');
  const submitLabel = submitButton.querySelector('span');
  const defaultSubmitLabel = submitLabel.textContent;
  const interestOptions = form.querySelectorAll('input[name="interest"]');

  const updateOtherField = () => {
    const isOther = form.querySelector('input[name="interest"][value="Other"]')?.checked ?? false;
    otherDetail.hidden = !isOther;
    otherInput.required = isOther;
    if (!isOther) otherInput.value = '';
    if (interestOptions.length) interestError.textContent = '';
  };

  interestOptions.forEach((option) => option.addEventListener('change', updateOtherField));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.hidden = true;
    status.classList.remove('form-status--success', 'form-status--error');
    form.querySelectorAll('[data-error-for]').forEach((element) => {
      element.textContent = '';
    });

    const interests = [...interestOptions].filter((option) => option.checked).map((option) => option.value);
    if (!interests.length) {
      interestError.textContent = 'Please choose at least one option.';
      interestOptions[0]?.focus();
      return;
    }

    if (!form.reportValidity()) {
      form.querySelector(':invalid')?.focus();
      return;
    }

    const formData = new FormData(form);
    const payload = {
      fullName: String(formData.get('fullName') || '').trim(),
      phone: String(formData.get('phone') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      age: Number(formData.get('age')),
      interest: interests,
      otherInterest: String(formData.get('otherInterest') || '').trim(),
      location: String(formData.get('location') || '').trim()
    };

    submitButton.disabled = true;
    submitLabel.textContent = 'Sending…';
    status.textContent = 'Sending your interest securely…';
    status.hidden = false;

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15000)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok !== true) {
        throw new Error('Submission failed');
      }

      status.classList.add('form-status--success');
      status.textContent = 'Thanks — your interest has been received. Opening the BUILVANTA WhatsApp community…';
      window.setTimeout(() => window.location.assign(whatsappInvite), 900);
    } catch {
      status.classList.add('form-status--error');
      status.textContent = 'We couldn’t send your details right now. Please try again in a moment.';
      submitButton.disabled = false;
      submitLabel.textContent = defaultSubmitLabel;
    }
  });

  submitButton.disabled = false;
})();
