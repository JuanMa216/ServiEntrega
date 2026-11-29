import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { ClientesModule } from './clientes/clientes.module';
import { DatabaseModule } from './database/database.module';
import { EmpleadosModule } from './empleados/empleados.module';
import { EnviosModule } from './envios/envios.module';
import { SedesModule } from './sedes/sedes.module';
import { TarifasModule } from './tarifas/tarifas.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    DatabaseModule,
    AuthModule,
    EnviosModule,
    ClientesModule,
    SedesModule,
    EmpleadosModule,
    TarifasModule,
  ],
})
export class AppModule {}
