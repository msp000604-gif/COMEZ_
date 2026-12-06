import {esc} from './shared.js';
import {uuid} from './core.js';

const campuses = {
  'University Antwerpen': ['Stadscampus', 'Campus Groenenborger', 'Campus Middelheim', 'Campus Drie Eiken'],
  'KU Leuven': ['Campus Carolus Antwerpen', 'Campus Sint-Andries Antwerpen']
};
const option = value => '<option>'+esc(value)+'</option>';

export const identityFields = `
<div class="name-pair"><label>Last name<input name="surname" autocomplete="family-name" maxlength="70" required></label>
<label>First name<input name="first" autocomplete="given-name" maxlength="60" required></label></div>
<label>Student number<input name="student" placeholder="e.g. s0220457" pattern="[sS][0-9]{7}" maxlength="8" autocapitalize="none" required></label>
<label>University<select name="university" required><option value="">Choose your university</option>${Object.keys(campuses).map(option).join('')}<option value="other">Other institution</option></select></label>
<label hidden>Which institution?<input name="otherUniversity" maxlength="70" disabled required></label>
<label>Campus<select name="campus" required disabled><option value="">Choose your university first</option></select></label>
<label hidden>Which campus?<input name="otherCampus" maxlength="70" disabled required></label>`;
export const consent = `<label class="inline"><input name="consent" type="checkbox" required><span>I voluntarily agree to take part in this prototype and consent to my registration details and answers being processed for this study. No real payment is taken. <strong>* (required)</strong></span></label>`;

export function setupFields(form) {
  const {university,campus,otherCampus,otherUniversity} = form.elements;
  function show(field, visible) {
    field.closest('label').hidden = !visible;
    field.disabled = !visible;
    if (!visible) field.value = '';
  }
  university.onchange = () => {
    show(otherUniversity, university.value === 'other');
    campus.disabled = !university.value;
    campus.innerHTML = '<option value="">Choose your campus</option>' +
      (campuses[university.value] || []).map(option).join('') + '<option value="other">Other campus</option>';
    if (university.value === 'other') campus.value = 'other';
    show(otherCampus, campus.value === 'other');
  };
  campus.onchange = () => show(otherCampus, campus.value === 'other');
}

export function readRegistration(f, tag) {
  const first = f.first.trim(), last = f.surname.trim();
  const university = (f.otherUniversity ?? f.university).trim();
  const campus = (f.otherCampus ?? f.campus).trim();
  if (!first || !last || !university || !campus || !f.consent) throw new Error('Enter your details and confirm your consent.');
  if (!uuid(tag)) throw new Error('Tap a valid COMEZ charm.');
  if ((first+' '+last).length > 100) throw new Error('Use up to 100 characters for your first and last names combined.');
  return {first_name:first,last_name:last,full_name:first+' '+last,student_number:f.student.toLowerCase(),university,campus_name:campus,campus:university+' · '+campus,registration_tag:tag,study_consent:true};
}

export function linkArgs(m) {
  if (!m?.study_consent || !uuid(m.registration_tag) || !m.full_name || !m.campus || !/^s\d{7}$/.test(m.student_number)) return null;
  return {p_student:m.student_number,p_name:m.full_name,p_campus:m.campus,p_tag:m.registration_tag};
}
