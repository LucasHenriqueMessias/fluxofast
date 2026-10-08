import { PrismaClient, UserRole } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  const emailArg = args.find(a => a.startsWith('--email='))?.split('=')[1];
  const nameArg = args.find(a => a.startsWith('--name='))?.split('=')[1] || 'Usuário';
  const roleArg = (args.find(a => a.startsWith('--role='))?.split('=')[1] || 'CLIENTE').toUpperCase() as UserRole;
  const companyArg = args.find(a => a.startsWith('--empresa='))?.split('=')[1];

  if (!emailArg) {
    console.log(`
Uso do comando:
  pnpm tsx scripts/provision_user.ts --email=usuario@empresa.com.br --name="Nome Completo" --role=CLIENTE --empresa="Nome da Empresa"

Opções de Role:
  --role=CLIENTE    (Cria ou vincula à empresa especificada)
  --role=CONSULTOR  (Modo Somente Leitura)
  --role=GESTOR     (Modo Somente Leitura Global)
    `);
    process.exit(1);
  }

  console.log(`\n=================================================`);
  console.log(`PROVISIONAMENTO DE USUÁRIO - FLUXOFAST 2026`);
  console.log(`=================================================`);
  console.log(`E-mail:   ${emailArg}`);
  console.log(`Nome:     ${nameArg}`);
  console.log(`Papel:    ${roleArg}`);

  let tenantId: string | null = null;

  if (roleArg === 'CLIENTE') {
    const companyName = companyArg || 'Empresa Padrão';
    console.log(`Empresa:  ${companyName}`);

    // Cria ou recupera a empresa
    let tenant = await prisma.tenant.findFirst({
      where: { companyName: companyName }
    });

    if (!tenant) {
      tenant = await prisma.tenant.create({
        data: { companyName: companyName }
      });
      console.log(`✔ Novo Tenant criado com ID: ${tenant.id}`);
    } else {
      console.log(`ℹ Tenant existente encontrado com ID: ${tenant.id}`);
    }

    tenantId = tenant.id;
  }

  // Cria ou atualiza a permissão na Whitelist
  const allowed = await prisma.allowedUser.upsert({
    where: { email: emailArg.toLowerCase() },
    update: {
      fullName: nameArg,
      role: roleArg,
      tenantId: tenantId
    },
    create: {
      email: emailArg.toLowerCase(),
      fullName: nameArg,
      role: roleArg,
      tenantId: tenantId
    }
  });

  console.log(`\n✔ SUCESSO: Usuário adicionado à Whitelist com ID: ${allowed.id}`);
  console.log(`O usuário já pode acessar http://localhost:3002 e solicitar seu Magic Link por e-mail!\n`);
}

main()
  .catch((e) => {
    console.error('Erro no provisionamento:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
