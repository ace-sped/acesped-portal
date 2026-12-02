const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const matricNumber = "ACE/TEST/2026/0001";
  const plainPassword = "student123";
  const hashedPassword = bcrypt.hashSync(plainPassword, 10);

  const existing = await prisma.student.findFirst({
    where: { matricNumber },
    include: { personalInfo: true },
  });

  let student;
  if (existing) {
    student = await prisma.student.update({
      where: { id: existing.id },
      data: {
        password: hashedPassword,
        status: "ACTIVE",
      },
      include: { personalInfo: true },
    });
    console.log("Updated existing test student");
  } else {
    student = await prisma.student.create({
      data: {
        matricNumber,
        password: hashedPassword,
        status: "ACTIVE",
        personalInfo: {
          create: {
            email: "student@aceportal.com",
            firstname: "Test",
            surname: "Student",
            dateOfBirth: "2000-01-01",
            gender: "Male",
            nationality: "Nigerian",
            phoneNumber: "08000000000",
            address: "Nsukka",
            homeAddress: "Nsukka",
            homeTown: "Nsukka",
            city: "Nsukka",
            state: "Enugu",
            country: "Nigeria",
            religion: "Christianity",
          },
        },
      },
      include: { personalInfo: true },
    });
    console.log("Created new test student");
  }

  console.log(
    JSON.stringify(
      {
        matricNumber: student.matricNumber,
        password: plainPassword,
        email: student.personalInfo?.email,
        status: student.status,
        loginUrl: "http://localhost:3000/students/login",
      },
      null,
      2
    )
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
