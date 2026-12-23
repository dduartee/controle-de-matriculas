import { AULAS_IFSC } from '../aulas.ts';
import { Campus } from '../campus.ts';

export const xanxere = new Campus({
  id: 'xanxere',
  name: 'Xanxerê',
  slots: AULAS_IFSC,
  timetableUrl: 'https://www.ifsc.edu.br/web/campus-xanxere/horario-de-aula',
  // Resolução 16/2026 do Colegiado do câmpus. Ao trocar de semestre, troque também a explicação.
  calendarUrl: 'https://www.ifsc.edu.br/web/campus-xanxere/calendario-academico',
  saturdays: { '2027/1': ['22/5', '26/6'], '2027/2': ['14/8', '28/8', '18/9', '2/10', '23/10', '6/11', '4/12'] },
  saturdaysNote:
    'Em 22/5 valem as aulas de quarta, e as da graduação são de manhã. Em 26/6 valem as de sexta. As datas podem mudar.',
});
