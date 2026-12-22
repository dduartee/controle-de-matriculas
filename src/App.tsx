import { useState } from 'react';
import { Flex } from '@chakra-ui/react';
import { ApprovedStep } from './components/ApprovedStep.tsx';
import { ConfirmDialog } from './components/ConfirmDialog.tsx';
import { Footer } from './components/Footer.tsx';
import { Header, type Step } from './components/Header.tsx';
import { NewData } from './components/NewData.tsx';
import { ScheduleStep } from './components/ScheduleStep.tsx';
import { UpcomingStep, type UpcomingView } from './components/UpcomingStep.tsx';
import { usePlanner } from './state/usePlanner.ts';

export default function App() {
  const planner = usePlanner();
  const [step, setStep] = useState<Step>(1);
  // Fica aqui para sobreviver à troca de etapa.
  const [view, setView] = useState<UpcomingView>({ show: 'all', text: '', turno: '', goal: '' });

  const go = (next: Step) => {
    setStep(next);
    window.scrollTo(0, 0);
  };

  return (
    <Flex direction="column" minH="100vh">
      <Header state={planner.state} step={step} onStep={go} />
      <NewData />

      {step === 1 && <ApprovedStep planner={planner} onNext={() => go(2)} />}
      {step === 2 && <UpcomingStep planner={planner} view={view} onView={setView} onSchedule={() => go(3)} />}
      {step === 3 && <ScheduleStep planner={planner} onBack={() => go(2)} />}
      <Footer />
      <ConfirmDialog planner={planner} />
    </Flex>
  );
}
