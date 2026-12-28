'use client';
import { useState } from 'react';
import { QuantityStepper } from '../QuantityStepper';
export function StepperDemo({ initial = 1, disabled = false }: { initial?: number; disabled?: boolean }) {
  const [v, setV] = useState(initial);
  return <QuantityStepper value={v} onChange={setV} onRemove={() => setV(0)} label="Whole milk" disabled={disabled} min={1} />;
}
