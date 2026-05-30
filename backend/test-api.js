const { PrismaClient } = require('@prisma/client');
const jwt = require('jsonwebtoken');
const prisma = new PrismaClient();

async function main() {
  const group = await prisma.group.findUnique({ where: { id: "34175faf-b0be-4ef8-bcd7-f394a13ced94" } });
  
  const token = jwt.sign(
    { sub: group.id, accountType: 'GROUP', email: group.username },
    'dev-access-secret-change-in-production',
    { expiresIn: '1d' }
  );

  const response = await fetch('http://localhost:4000/api/group/notifications', {
    headers: { 'Authorization': `Bearer ${token}` }
  });

  const data = await response.json();
  console.log("API Response:", JSON.stringify(data, null, 2));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
