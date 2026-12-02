// El caso de negocio: fórmulas de los indicadores, recuperación y costo a 3 años
import { describe, expect, it } from 'vitest';
import { SUPUESTOS, beneficios, costoAcumulado, cruce, indicadores, inversion, plataformas, recuperacion, sensibilidad } from '../negocio/casoNegocio.js';

describe('caso de negocio', () => {
  it('ahorro = horas ahorradas × costo por hora', () => {
    const b = beneficios();
    expect(b.horasAhorradas).toBeCloseTo((850 * 10) / 60, 1);
    expect(b.tiempo).toBeCloseTo(b.horasAhorradas * SUPUESTOS.costoHora, 0);
  });
  it('recuperación = inversión ÷ beneficio neto mensual', () => {
    const b = beneficios();
    expect(inversion()).toBe(8000);
    expect(recuperacion()).toBeCloseTo(8000 / b.neto, 1);
    const [pes, esp, opt] = sensibilidad();
    expect(pes.meses).toBeGreaterThan(esp.meses);
    expect(opt.meses).toBeLessThan(esp.meses);
  });
  it('los indicadores tienen fórmula, antes y meta', () => {
    const lista = indicadores();
    expect(lista.length).toBeGreaterThanOrEqual(3);
    lista.forEach((i) => { expect(i.formula).toMatch(/÷|×/); expect(i.antes).not.toBe(i.despues); });
  });
  it('TCO a 3 años = inicial + 36 meses', () => {
    plataformas().forEach((p) => expect(p.tco3).toBe(Math.round(p.inicial + 36 * p.mensual)));
    expect(costoAcumulado().length).toBe(37);
    expect(cruce().find((c) => c.id === 'shopify').mes).toBeGreaterThan(0);
  });
});
