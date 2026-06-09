import { ELECTIVE_ORDER, REQUIRED_ELECTIVE_COUNT } from './constants';

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);

const validateNumberInRange = (value, label, min, max) => {
  if (!isNumber(value)) {
    return { valid: false, message: `${label}必须是数字` };
  }

  if (value < min || value > max) {
    return { valid: false, message: `${label}必须在 ${min}-${max} 分之间` };
  }

  return null;
};

export function validateScores(data) {
  if (typeof data !== 'object' || data === null) {
    return { valid: false, message: '成绩数据格式错误' };
  }

  const requiredMainSubjects = [
    ['chinese', '语文'],
    ['math', '数学'],
    ['english', '英语']
  ];

  for (const [field, label] of requiredMainSubjects) {
    const error = validateNumberInRange(data[field], label, 0, 150);
    if (error) return error;
  }

  if (!Array.isArray(data.electives)) {
    return { valid: false, message: '选科成绩必须是数组' };
  }

  if (data.electives.length !== REQUIRED_ELECTIVE_COUNT) {
    return { valid: false, message: '必须选择三门选科' };
  }

  const selectedSubjects = new Set();

  for (const elective of data.electives) {
    if (typeof elective !== 'object' || elective === null) {
      return { valid: false, message: '选科数据格式错误' };
    }

    if (typeof elective.subject !== 'string' || elective.subject.trim() === '') {
      return { valid: false, message: '选科科目不能为空' };
    }

    if (!ELECTIVE_ORDER.includes(elective.subject)) {
      return { valid: false, message: `${elective.subject}不是有效选科` };
    }

    if (selectedSubjects.has(elective.subject)) {
      return { valid: false, message: '选科不能重复' };
    }

    selectedSubjects.add(elective.subject);

    const error = validateNumberInRange(elective.score, elective.subject, 0, 100);
    if (error) return error;
  }

  return { valid: true };
}

export default validateScores;
