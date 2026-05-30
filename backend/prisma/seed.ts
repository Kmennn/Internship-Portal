import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...\n');

  // ─── Clean existing data ───────────────────────────
  await prisma.auditLog.deleteMany();
  await prisma.session.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.review.deleteMany();
  await prisma.memberContribution.deleteMany();
  await prisma.report.deleteMany();
  await prisma.groupMember.deleteMany();
  await prisma.group.deleteMany();
  await prisma.batch.deleteMany();
  await prisma.mentor.deleteMany();
  await prisma.admin.deleteMany();

  const hash = (pw: string) => bcrypt.hashSync(pw, 12);

  // ─── Admin ─────────────────────────────────────────
  const admin = await prisma.admin.create({
    data: {
      name: 'System Administrator',
      email: 'admin@institute.edu',
      passwordHash: hash('Admin@123'),
    },
  });
  console.log('✅ Admin created: admin@institute.edu / Admin@123');

  // ─── Batch ─────────────────────────────────────────
  const batch = await prisma.batch.create({
    data: {
      name: 'Summer Internship 2026',
      startDate: new Date('2026-06-01'),
      endDate: new Date('2026-08-31'),
      totalWeeks: 12,
      status: 'ACTIVE',
      config: { submissionDay: 'Friday', maxFilesPerReport: 5, maxFileSizeMB: 25 },
    },
  });
  console.log(`✅ Batch created: ${batch.name}`);

  // ─── Mentors ───────────────────────────────────────
  const mentor1 = await prisma.mentor.create({
    data: {
      name: 'Dr. Priya Sharma',
      email: 'priya.sharma@institute.edu',
      phone: '+91-9876543210',
      passwordHash: hash('Mentor@123'),
      expertiseTags: ['Machine Learning', 'Data Science', 'Python'],
      maxGroups: 5,
      mustChangePassword: true,
    },
  });
  console.log(`✅ Mentor created: ${mentor1.name} (priya.sharma@institute.edu / Mentor@123)`);

  const mentor2 = await prisma.mentor.create({
    data: {
      name: 'Prof. Rajesh Kumar',
      email: 'rajesh.kumar@institute.edu',
      phone: '+91-9876543211',
      passwordHash: hash('Mentor@123'),
      expertiseTags: ['Web Development', 'Cloud Computing', 'DevOps'],
      maxGroups: 5,
      mustChangePassword: true,
    },
  });
  console.log(`✅ Mentor created: ${mentor2.name} (rajesh.kumar@institute.edu / Mentor@123)`);

  // ─── Groups ────────────────────────────────────────
  const groups = [
    {
      groupCode: 'GRP-001',
      username: 'group001',
      projectTitle: 'AI-Powered Student Analytics Dashboard',
      projectDescription: 'Building an ML-based analytics platform to track and predict student performance.',
      mentorId: mentor1.id,
      members: [
        { name: 'Ananya Patel', rollNumber: 'CS2021001', email: 'ananya@student.edu', phone: '+91-9001000001' },
        { name: 'Rahul Mehta', rollNumber: 'CS2021002', email: 'rahul@student.edu', phone: '+91-9001000002' },
        { name: 'Sneha Gupta', rollNumber: 'CS2021003', email: 'sneha@student.edu', phone: '+91-9001000003' },
      ],
    },
    {
      groupCode: 'GRP-002',
      username: 'group002',
      projectTitle: 'Smart Campus Navigation App',
      projectDescription: 'Indoor navigation app using BLE beacons for campus wayfinding.',
      mentorId: mentor1.id,
      members: [
        { name: 'Vikram Singh', rollNumber: 'CS2021004', email: 'vikram@student.edu', phone: '+91-9001000004' },
        { name: 'Pooja Reddy', rollNumber: 'CS2021005', email: 'pooja@student.edu', phone: '+91-9001000005' },
      ],
    },
    {
      groupCode: 'GRP-003',
      username: 'group003',
      projectTitle: 'Cloud-Based Inventory Management System',
      projectDescription: 'Full-stack inventory system with real-time tracking and analytics.',
      mentorId: mentor2.id,
      members: [
        { name: 'Arjun Nair', rollNumber: 'CS2021006', email: 'arjun@student.edu', phone: '+91-9001000006' },
        { name: 'Deepika Joshi', rollNumber: 'CS2021007', email: 'deepika@student.edu', phone: '+91-9001000007' },
        { name: 'Karthik Iyer', rollNumber: 'CS2021008', email: 'karthik@student.edu', phone: '+91-9001000008' },
        { name: 'Meera Shah', rollNumber: 'CS2021009', email: 'meera@student.edu', phone: '+91-9001000009' },
      ],
    },
  ];

  for (const g of groups) {
    const group = await prisma.group.create({
      data: {
        batchId: batch.id,
        groupCode: g.groupCode,
        username: g.username,
        passwordHash: hash('Group@123'),
        projectTitle: g.projectTitle,
        projectDescription: g.projectDescription,
        mentorId: g.mentorId,
        mustChangePassword: true,
        members: {
          create: g.members.map(({ rollNumber, ...m }, idx) => ({ ...m, orderIndex: idx })),
        },
      },
      include: { members: true },
    });

    console.log(`✅ Group created: ${g.groupCode} (${g.username} / Group@123) — ${group.members.length} members`);

    // Create two sample reports per group
    for (let week = 1; week <= 2; week++) {
      const report = await prisma.report.create({
        data: {
          groupId: group.id,
          weekNumber: week,
          content: {
            workCompleted: `Week ${week}: Completed initial ${week === 1 ? 'project setup, environment configuration, and requirement analysis' : 'UI prototyping, database design, and API endpoint planning'}.`,
            challenges: `Week ${week}: ${week === 1 ? 'Setting up the development environment across all team members\' machines' : 'Finalizing the database schema and handling edge cases in data modeling'}.`,
            plannedNextWeek: `Week ${week + 1}: ${week === 1 ? 'Begin UI development and backend API implementation' : 'Start integration testing and implement core features'}.`,
            totalHours: 30 + week * 5,
          },
          status: week === 1 ? 'APPROVED' : 'SUBMITTED',
          submittedAt: new Date(Date.now() - (3 - week) * 7 * 24 * 60 * 60 * 1000),
          memberContributions: {
            create: group.members.map((member) => ({
              memberId: member.id,
              description: `Contributed to ${week === 1 ? 'requirement gathering and initial setup' : 'implementation and testing'}.`,
              hoursSpent: Math.floor(Math.random() * 10) + 5,
            })),
          },
        },
      });

      // Add review for week 1 reports
      if (week === 1) {
        await prisma.review.create({
          data: {
            reportId: report.id,
            mentorId: g.mentorId,
            overallRating: 7 + Math.floor(Math.random() * 3),
            feedback: 'Good progress for the first week. The team has shown a solid understanding of the project requirements. Keep up the momentum.',
            decision: 'APPROVED',
            inlineComments: [
              { section: 'workCompleted', comment: 'Well documented progress.' },
              { section: 'challenges', comment: 'Consider using Docker for consistent environments.' },
            ],
          },
        });
      }
    }
  }

  // ─── Sample Announcement ───────────────────────────
  await prisma.announcement.create({
    data: {
      authorId: admin.id,
      title: 'Welcome to Summer Internship 2026!',
      body: 'Welcome everyone! Please make sure to submit your weekly reports by Friday 11:59 PM. Review the submission guidelines in the portal. Best of luck with your projects!',
      audience: 'ALL',
    },
  });
  console.log('✅ Sample announcement created');

  console.log('\n🎉 Seed completed successfully!\n');
  console.log('─── Default Credentials ───');
  console.log('Admin:  admin@institute.edu / Admin@123');
  console.log('Mentor: priya.sharma@institute.edu / Mentor@123');
  console.log('Mentor: rajesh.kumar@institute.edu / Mentor@123');
  console.log('Group:  group001 / Group@123');
  console.log('Group:  group002 / Group@123');
  console.log('Group:  group003 / Group@123');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
