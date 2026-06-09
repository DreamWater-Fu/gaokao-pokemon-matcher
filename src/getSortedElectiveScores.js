import { ELECTIVE_ORDER, REQUIRED_ELECTIVE_COUNT } from './constants';

export function getSortedElectiveScores(electives) {
  const scoreBySubject = new Map(
    electives.map((item) => [item.subject, item.score])
  );

  const sortedScores = ELECTIVE_ORDER
    .filter((subject) => scoreBySubject.has(subject))
    .map((subject) => scoreBySubject.get(subject))
    .slice(0, REQUIRED_ELECTIVE_COUNT);

  while (sortedScores.length < REQUIRED_ELECTIVE_COUNT) {
    sortedScores.push(0);
  }

  return sortedScores;
}

export default getSortedElectiveScores;
