import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.admin.findUnique({ where: { email: 'admin@institute.edu' } });
  console.log('Admin found:', admin ? 'Yes' : 'No');
  if (admin) {
    const isValid = await bcrypt.compare('Admin@123', admin.passwordHash);
    console.log('Password valid:', isValid);
  }
}

main().finally(() => prisma.$disconnect());
