import { PrismaService } from '../../../prisma/prisma.service';

export async function selectPower(prisma: PrismaService, companyId?: number) {
  // สร้างเงื่อนไขในการค้นหา
  const where = companyId ? { companyId: Number(companyId) } : undefined;

  // คำสั่งดึงข้อมูล power ทั้งหมด
  const powers = await prisma.power.findMany({
    where,
    select: {
      id: true,
      companyId: true,
      name: true,
      hourListId: true,
    },
  });

  // เรียงตามตัวอักษร (A-Z) แบบ Case-insensitive และ Natural sort
  return powers.sort((a, b) =>
    a.name.localeCompare(b.name, undefined, {
      sensitivity: 'base',
      numeric: true,
    }),
  );
}
