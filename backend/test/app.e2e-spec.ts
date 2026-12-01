import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PgExceptionFilter } from '../src/common/filters/pg-exception.filter';

describe('ServiEntrega API (e2e)', () => {
  let app: INestApplication;
  const currentYear = new Date().getFullYear();
  const guia1 = `GUIA-${currentYear}-000001`;
  const guia3 = `GUIA-${currentYear}-000003`;

  let clienteToken: string;
  let nuevoClienteToken: string;
  let empleadoToken: string;
  let adminToken: string;
  let createdGuia: string;
  let createdSedeId: number;
  let createdTarifaId: number;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new PgExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Seguridad sin autenticación y AuthModule', () => {
    it('prohíbe tracking público sin token JWT (401)', async () => {
      await request(app.getHttpServer()).get('/api/envios').expect(401);
      await request(app.getHttpServer()).get(`/api/envios/${guia1}`).expect(401);
      await request(app.getHttpServer())
        .get('/api/envios/cotizar?peso_kg=2&largo_cm=20&ancho_cm=20&alto_cm=10&valor_declarado=50000')
        .expect(401);
      await request(app.getHttpServer()).get('/api/auth/me').expect(401);
    });

    it('rechaza campos no permitidos en DTO (ValidationPipe forbidNonWhitelisted)', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          identificador: '2000000001',
          password: 'ClaveDemo2026*',
          campoExtraMalicioso: true,
        })
        .expect(400);
    });

    it('permite autoregistro web de cliente y rechaza duplicado (409)', async () => {
      const payload = {
        dni_nit: '3000000099',
        nombres: 'Lucía',
        apellidos: 'Fernández',
        telefono: '3181112233',
        correo: 'lucia.fernandez@correo.com',
        direccion_residencia: 'Calle 50 # 10-20, Bogotá',
        password: 'MiClaveSegura2026*',
      };

      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(payload)
        .expect(201);

      expect(res.body.dni_nit).toBe('3000000099');

      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(payload)
        .expect(409);
    });

    it('autentica cliente recién registrado, cliente seed, empleado y admin', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ identificador: '2000000001', password: 'ClaveIncorrecta' })
        .expect(401);

      const newClientLogin = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          identificador: 'lucia.fernandez@correo.com',
          password: 'MiClaveSegura2026*',
        })
        .expect(201);
      nuevoClienteToken = newClientLogin.body.access_token;
      expect(newClientLogin.body.user.rol).toBe('CLIENTE');

      const clientLogin = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ identificador: '2000000001', password: 'ClaveDemo2026*' })
        .expect(201);
      clienteToken = clientLogin.body.access_token;

      const empLogin = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ identificador: '1000000002', password: 'ClaveDemo2026*' })
        .expect(201);
      empleadoToken = empLogin.body.access_token;
      expect(empLogin.body.user.id_sede).toBe(1);

      const adminLogin = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          identificador: 'admin@servientrega.local',
          password: 'ClaveDemo2026*',
        })
        .expect(201);
      adminToken = adminLogin.body.access_token;
      expect(adminLogin.body.user.rol).toBe('ADMINISTRADOR');
    });

    it('retorna perfil propio en GET /api/auth/me según rol', async () => {
      const meClient = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${clienteToken}`)
        .expect(200);
      expect(meClient.body.dni_nit).toBe('2000000001');
      expect(meClient.body.rol).toBe('CLIENTE');

      const meEmp = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${empleadoToken}`)
        .expect(200);
      expect(meEmp.body.dni_nit).toBe('1000000002');
      expect(meEmp.body.id_sede).toBe(1);
    });
  });

  describe('RLS y Control de Roles en Envíos y Cotización', () => {
    it('cotiza flete con fn_cotizar_flete para cliente autenticado', async () => {
      const res = await request(app.getHttpServer())
        .get(
          '/api/envios/cotizar?peso_kg=2.5&largo_cm=30&ancho_cm=20&alto_cm=15&valor_declarado=150000',
        )
        .set('Authorization', `Bearer ${clienteToken}`)
        .expect(200);

      expect(Number(res.body.peso_facturable_kg)).toBe(2.5);
      expect(Number(res.body.costo_total)).toBe(17750);
    });

    it('aplica RLS estricto para clientes (solo ven sus propios envíos)', async () => {
      const emptyList = await request(app.getHttpServer())
        .get('/api/envios')
        .set('Authorization', `Bearer ${nuevoClienteToken}`)
        .expect(200);
      expect(emptyList.body).toEqual([]);

      await request(app.getHttpServer())
        .get(`/api/envios/${guia1}`)
        .set('Authorization', `Bearer ${nuevoClienteToken}`)
        .expect(404);

      const clientList = await request(app.getHttpServer())
        .get('/api/envios')
        .set('Authorization', `Bearer ${clienteToken}`)
        .expect(200);
      const guias = clientList.body.map((e: any) => e.numero_guia);
      expect(guias).toContain(guia1);
      expect(guias).not.toContain(guia3);

      await request(app.getHttpServer())
        .get(`/api/envios/${guia3}`)
        .set('Authorization', `Bearer ${clienteToken}`)
        .expect(404);
    });

    it('bloquea rutas operativas/admin para rol CLIENTE (403)', async () => {
      await request(app.getHttpServer())
        .get('/api/clientes')
        .set('Authorization', `Bearer ${clienteToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .get('/api/empleados')
        .set('Authorization', `Bearer ${clienteToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .post('/api/envios')
        .set('Authorization', `Bearer ${clienteToken}`)
        .send({})
        .expect(403);
    });
  });

  describe('Operación de Empleado: Clientes, Admisión y Transición de Estados', () => {
    it('lista sedes activas y registra/actualiza un cliente', async () => {
      const sedesRes = await request(app.getHttpServer())
        .get('/api/sedes/activas')
        .set('Authorization', `Bearer ${empleadoToken}`)
        .expect(200);
      expect(sedesRes.body.length).toBe(3);

      const created = await request(app.getHttpServer())
        .post('/api/clientes')
        .set('Authorization', `Bearer ${empleadoToken}`)
        .send({
          dni_nit: '3000000100',
          nombres: 'Miguel',
          apellidos: 'Díaz',
          telefono: '3170001122',
          correo: 'miguel.diaz@correo.com',
          direccion_residencia: 'Calle 70 # 15-10, Bogotá',
        })
        .expect(201);
      expect(created.body.dni_nit).toBe('3000000100');

      const updated = await request(app.getHttpServer())
        .patch('/api/clientes/3000000100')
        .set('Authorization', `Bearer ${empleadoToken}`)
        .send({ telefono: '3179990000' })
        .expect(200);
      expect(updated.body.telefono).toBe('3179990000');
    });

    it('rechaza auto-envío cuando remitente y destinatario tienen el mismo DNI (400)', async () => {
      await request(app.getHttpServer())
        .post('/api/envios')
        .set('Authorization', `Bearer ${empleadoToken}`)
        .send({
          dni_remitente: '2000000001',
          dni_destinatario: '2000000001',
          modalidad_entrega: 'DOMICILIO',
          direccion_destino: 'Calle 70 # 15-10, Bogotá',
          ciudad_destino: 'Bogotá D.C.',
          peso_kg: 2,
          largo_cm: 20,
          ancho_cm: 20,
          alto_cm: 10,
          valor_declarado: 50000,
        })
        .expect(400);
    });

    it('admite envío forzando sede del empleado y valida transiciones secuenciales', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/envios')
        .set('Authorization', `Bearer ${empleadoToken}`)
        .send({
          dni_remitente: '2000000001',
          dni_destinatario: '3000000100',
          id_sede_origen: 99,
          id_empleado_admision: '9999999999',
          modalidad_entrega: 'DOMICILIO',
          direccion_destino: 'Calle 70 # 15-10, Bogotá',
          ciudad_destino: 'Bogotá D.C.',
          peso_kg: 3,
          largo_cm: 20,
          ancho_cm: 20,
          alto_cm: 10,
          valor_declarado: 100000,
        })
        .expect(201);

      createdGuia = res.body.numero_guia;
      expect(createdGuia).toMatch(new RegExp(`^GUIA-${currentYear}-\\d{6}$`));
      expect(res.body.id_sede_origen).toBe(1);
      expect(res.body.estado_actual).toBe('Admitido');

      // Salto inválido Admitido -> Entregado (trigger P0001 -> 400)
      await request(app.getHttpServer())
        .patch(`/api/envios/${createdGuia}/estado`)
        .set('Authorization', `Bearer ${empleadoToken}`)
        .send({ estado: 'Entregado', observacion: 'Salto inválido' })
        .expect(400);

      // Ciclo válido Admitido -> En tránsito -> En reparto -> Entregado
      await request(app.getHttpServer())
        .patch(`/api/envios/${createdGuia}/estado`)
        .set('Authorization', `Bearer ${empleadoToken}`)
        .send({ estado: 'En tránsito', observacion: 'Despachado' })
        .expect(200);

      await request(app.getHttpServer())
        .patch(`/api/envios/${createdGuia}/estado`)
        .set('Authorization', `Bearer ${empleadoToken}`)
        .send({ estado: 'En reparto', observacion: 'En vehículo' })
        .expect(200);

      const delivered = await request(app.getHttpServer())
        .patch(`/api/envios/${createdGuia}/estado`)
        .set('Authorization', `Bearer ${empleadoToken}`)
        .send({ estado: 'Entregado', observacion: 'Entregado OK' })
        .expect(200);
      expect(delivered.body.estado_actual).toBe('Entregado');

      // Bloqueo tras Entregado (trigger P0001 -> 400)
      await request(app.getHttpServer())
        .patch(`/api/envios/${createdGuia}/estado`)
        .set('Authorization', `Bearer ${empleadoToken}`)
        .send({ estado: 'Entregado', observacion: 'Intento post entrega' })
        .expect(400);
    });

    it('bloquea rutas exclusivas de administrador para rol EMPLEADO (403)', async () => {
      await request(app.getHttpServer())
        .get('/api/empleados')
        .set('Authorization', `Bearer ${empleadoToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .get('/api/tarifas')
        .set('Authorization', `Bearer ${empleadoToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .post('/api/sedes')
        .set('Authorization', `Bearer ${empleadoToken}`)
        .send({})
        .expect(403);
    });
  });

  describe('Administración: Auditoría, Sedes, Empleados y Tarifas', () => {
    it('permite al administrador auditar envíos y gestionar sedes', async () => {
      const audit = await request(app.getHttpServer())
        .get('/api/envios')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      expect(audit.body.length).toBeGreaterThanOrEqual(4);

      const sede = await request(app.getHttpServer())
        .post('/api/sedes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          nombre_comercial: 'Sucursal Bucaramanga',
          direccion: 'Cra 27 # 34-10',
          ciudad: 'Bucaramanga',
          departamento: 'Santander',
          telefono_contacto: '6075550199',
          horario_atencion: 'Lun-Sáb 08:00-18:00',
        })
        .expect(201);
      createdSedeId = sede.body.id_sede;
      expect(sede.body.activa).toBe(true);

      const patchedSede = await request(app.getHttpServer())
        .patch(`/api/sedes/${createdSedeId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ activa: false })
        .expect(200);
      expect(patchedSede.body.activa).toBe(false);
    });

    it('permite crear empleado con cuenta, autenticarlo y luego desactivarlo', async () => {
      const emp = await request(app.getHttpServer())
        .post('/api/empleados')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          dni_nit: '1000000099',
          nombres: 'Elena',
          apellidos: 'Rojas',
          telefono: '3115556677',
          correo: 'elena.rojas@servientrega.local',
          direccion_residencia: 'Av 6 # 20-10, Cali',
          cargo_operativo: 'Auxiliar Operativa',
          id_sede: 3,
          password: 'ClaveElena2026*',
        })
        .expect(201);

      expect(emp.body.dni_nit).toBe('1000000099');
      expect(emp.body.password_hash).toBeUndefined();

      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ identificador: '1000000099', password: 'ClaveElena2026*' })
        .expect(201);

      await request(app.getHttpServer())
        .patch('/api/empleados/1000000099')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ activo: false })
        .expect(200);

      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ identificador: '1000000099', password: 'ClaveElena2026*' })
        .expect(401);
    });

    it('permite gestionar tarifas asegurando única tarifa vigente', async () => {
      const nuevaTarifa = await request(app.getHttpServer())
        .post('/api/tarifas')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          nombre_tarifa: 'Tarifa Especial 2026',
          tarifa_base: 10000,
          valor_por_kg: 3000,
          divisor_volumetrico: 5000,
          porcentaje_seguro: 0.02,
          activar: true,
        })
        .expect(201);

      createdTarifaId = nuevaTarifa.body.id_tarifa;
      expect(nuevaTarifa.body.vigente).toBe(true);

      const list = await request(app.getHttpServer())
        .get('/api/tarifas')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      const vigentes = list.body.filter((t: any) => t.vigente === true);
      expect(vigentes.length).toBe(1);
      expect(vigentes[0].id_tarifa).toBe(createdTarifaId);

      // Reactivar la tarifa original (id=1)
      const reactivated = await request(app.getHttpServer())
        .patch('/api/tarifas/1/activar')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      expect(reactivated.body.vigente).toBe(true);
    });
  });
});
