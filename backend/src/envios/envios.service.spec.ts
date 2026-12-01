import { DatabaseService } from '../database/database.service';
import { EnviosService } from './envios.service';

describe('EnviosService', () => {
  let service: EnviosService;
  let clientQuery: jest.Mock;
  let db: { withUserContext: jest.Mock };

  beforeEach(() => {
    clientQuery = jest.fn().mockResolvedValue({ rows: [] });
    db = {
      withUserContext: jest.fn(async (_user, work) =>
        work({ query: clientQuery }),
      ),
    };
    service = new EnviosService(db as unknown as DatabaseService);
  });

  it('debe forzar id_empleado_admision e id_sede_origen para rol EMPLEADO', async () => {
    clientQuery.mockResolvedValueOnce({
      rows: [{ numero_guia: 'GUIA-2026-000004' }],
    });

    await service.create(
      {
        dniNit: '1000000002',
        correo: 'carlos@servientrega.local',
        nombres: 'Carlos',
        apellidos: 'Gómez',
        rol: 'EMPLEADO',
        idSede: 1,
      },
      {
        dni_remitente: '2000000001',
        dni_destinatario: '2000000002',
        id_sede_origen: 99,
        id_empleado_admision: '9999999999',
        modalidad_entrega: 'DOMICILIO',
        direccion_destino: 'Calle 10 # 20-30',
        ciudad_destino: 'Medellín',
        peso_kg: 2,
        largo_cm: 20,
        ancho_cm: 20,
        alto_cm: 10,
        valor_declarado: 50000,
      },
    );

    const [, params] = clientQuery.mock.calls[0];
    expect(params[2]).toBe('1000000002');
    expect(params[3]).toBe(1);
  });

  it('debe consultar la vista correspondiente al rol con parámetros seguros', async () => {
    await service.findAll(
      {
        dniNit: '2000000001',
        correo: 'mateo@correo.com',
        nombres: 'Mateo',
        apellidos: 'Vargas',
        rol: 'CLIENTE',
        idSede: null,
      },
      { estado: 'Admitido', search: 'GUIA-2026' },
    );

    const [sql, params] = clientQuery.mock.calls[0];
    expect(sql).toContain('FROM v_tracking_envio');
    expect(sql).toContain('estado_actual = $1');
    expect(sql).toContain('ILIKE $2');
    expect(params).toEqual(['Admitido', '%GUIA-2026%']);
  });

  it('debe rechazar auto-envío cuando remitente y destinatario tienen el mismo DNI', async () => {
    await expect(
      service.create(
        {
          dniNit: '1000000002',
          correo: 'carlos@servientrega.local',
          nombres: 'Carlos',
          apellidos: 'Gómez',
          rol: 'EMPLEADO',
          idSede: 1,
        },
        {
          dni_remitente: '2000000001',
          dni_destinatario: '2000000001',
          modalidad_entrega: 'DOMICILIO',
          direccion_destino: 'Calle 10 # 20-30',
          ciudad_destino: 'Medellín',
          peso_kg: 2,
          largo_cm: 20,
          ancho_cm: 20,
          alto_cm: 10,
          valor_declarado: 50000,
        },
      ),
    ).rejects.toThrow('DNI/NIT distinto');
  });
});
