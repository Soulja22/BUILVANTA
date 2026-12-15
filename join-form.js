(() => {
  const form = document.querySelector('#interest-form');
  if (!form) return;

  const whatsappInvite = 'https://chat.whatsapp.com/Bmo7FS2KYAz9pWbSEB3Sj0?s=cl&p=a&iam=2';

  const status = document.querySelector('#form-status');
  const otherDetail = document.querySelector('#other-detail');
  const otherInput = document.querySelector('#other-interest');
  const interestError = form.querySelector('[data-error-for="interest"]');
  const submitButton = form.querySelector('button[type="submit"]');
  const interestOptions = form.querySelectorAll('input[name="interest"]');

  const updateOtherField = () => {
    const isOther = form.querySelector('input[name="interest"][value="Other"]')?.checked ?? false;
    otherDetail.hidden = !isOther;
    otherInput.required = isOther;
    if (!isOther) otherInput.value = '';
    if (interestOptions.length) interestError.textContent = '';
  };

  interestOptions.forEach((option) => option.addEventListener('change', updateOtherField));

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    status.hidden = true;
    form.querySelectorAll('[data-error-for]').forEach((element) => {
      element.textContent = '';
    });

    const hasInterest = [...interestOptions].some((option) => option.checked);
    if (!hasInterest) {
      interestError.textContent = 'Please choose at least one option.';
      interestOptions[0]?.focus();
      return;
    }

    if (!form.reportValidity()) {
      const invalid = form.querySelector(':invalid');
      invalid?.focus();
      return;
    }

    status.textContent = 'Taking you to the BUILVANTA WhatsApp community…';
    status.hidden = false;
    window.location.assign(whatsappInvite);
  });

  submitButton.disabled = false;
})();
