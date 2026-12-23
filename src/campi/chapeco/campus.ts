import { AULAS_IFSC } from '../aulas.ts';
import { Campus } from '../campus.ts';

export const chapeco = new Campus({
  id: 'chapeco',
  name: 'Chapecó',
  slots: AULAS_IFSC,
  timetableUrl: 'https://www.ifsc.edu.br/web/campus-chapeco/horario-de-aula',
  calendarUrl: 'https://www.ifsc.edu.br/web/campus-chapeco/calendario-academico',
  saturdays: { '2027/1': ['15/5', '19/6'], '2027/2': ['28/8', '11/9', '25/9', '16/10', '6/11'] },
  saturdaysNote:
    'Pode haver aula nesses dias. O câmpus ainda não informou de quais disciplinas, e as datas podem mudar.',
});
