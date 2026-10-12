/* eslint-disable @typescript-eslint/no-floating-promises */
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as express from 'express';
import * as path from 'path';
import { rateLimit } from 'express-rate-limit';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // ✅ เปิด trust proxy (จำเป็นเมื่ออยู่หลัง Reverse Proxy เช่น Nginx / Cloudflare / Gateway)
  (app.getHttpAdapter().getInstance() as express.Application).set(
    'trust proxy',
    1,
  );

  // ✅ 1. Brute Force Protection สำหรับ Login (รองรับผู้ใช้งาน 2,000 คน)
  // - ป้องกันการสุ่มรหัสผ่าน: อนุญาตให้ลองผิดได้ไม่เกิน 30 ครั้ง ใน 1 นาที ต่อ 1 บัญชี (email)
  // - skipSuccessfulRequests: true (ถ้าล็อกอินผ่านจะไม่นับ ทำให้ผู้ใช้ 2,000 คนไม่โดนบล็อก)
  // - keyGenerator แยกตาม email: แม้อยู่ในออฟฟิศ/IP เดียวกัน 2,000 คน ก็ไม่บล็อกรวมกัน
  const authLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 นาที
    max: 30, // ป้อนรหัสผิดได้ไม่เกิน 30 ครั้ง ต่อ 1 บัญชี ใน 1 นาที
    skipSuccessfulRequests: true, // ล็อกอินสำเร็จไม่นับโควตา
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      statusCode: 429,
      message:
        'คุณป้อนรหัสผ่านผิดเกินจำนวนที่กำหนด กรุณารอ 1 นาที แล้วลองใหม่อีกครั้ง',
    },
    keyGenerator: (req: express.Request) => {
      const body = req.body as { email?: unknown } | undefined;
      const email =
        typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
      if (email) {
        return `auth_email_${email}`; // นับโควตาแยกตาม email ของแต่ละคน
      }
      return `auth_ip_${req.ip || 'unknown'}`;
    },
    validate: { trustProxy: false, xForwardedForHeader: false },
  });
  app.use('/api/auth/login', authLimiter);

  // ✅ 2. General Rate Limit สำหรับ API ทั่วไป (รองรับ 2,000 คน)
  // - แยกนับตาม Token (Authorization Header) สำหรับผู้ใช้ที่ล็อกอินแล้ว
  // - นับตาม IP สำหรับผู้ใช้ทั่วไป/Guest
  // - ป้องกันปัญหาผู้ใช้ 2,000 คนที่อยู่ออฟฟิศเดียวกัน (NAT IP เดียวกัน) ไม่ให้โดนบล็อกรวมกัน
  const generalLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 นาที
    max: 500, // 500 requests ต่อนาที ต่อผู้ใช้/IP (รองรับการเปิดหลายแท็บและโหลด Dashboard ได้อย่างลื่นไหล)
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      statusCode: 429,
      message: 'Too many requests, please try again later.',
    },
    keyGenerator: (req: express.Request) => {
      const authHeader = req.headers['authorization'];
      if (authHeader) {
        return authHeader; // นับตาม Token แต่ละคน
      }
      return req.ip || 'unknown'; // ถ้าไม่มี Token นับตาม IP
    },
    validate: { trustProxy: false },
  });
  app.use(generalLimiter);

  // ✅ เปิด CORS ทั้งหมด (ทุก domain, ทุก method, ทุก header)
  app.enableCors({
    origin: [
      'http://localhost:3000',
      'http://192.168.20.74:3000',
      'https://ppcd.edl.com.la',
    ],
    credentials: true,
  });

  // ตั้งค่า Swagger
  const config = new DocumentBuilder()
    .setTitle('API Documentation')
    .setDescription('The API description')
    .setVersion('1.0')
    .addTag('API') // สามารถลบหรือแก้ไขได้ตามหมวด
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);

  app.setGlobalPrefix('api');
  // ✅ STATIC FILES (รองรับ Windows / Linux)
  const uploadBasePath = process.env.UPLOAD_BASE_PATH;
  if (!uploadBasePath) {
    throw new Error('UPLOAD_BASE_PATH is not defined');
  }

  app.use('/upload', express.static(path.resolve(uploadBasePath)));

  // app.enableShutdownHooks();

  await app.listen(4000);
}
bootstrap();
