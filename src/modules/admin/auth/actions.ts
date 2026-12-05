"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { connectDB } from "@/shared/lib/db";
import { Business, Professional, User } from "@/domain/models";
import { createSession, destroySession } from "@/modules/admin/auth/session";
import { defaultWeekly } from "@/domain/business/defaults";
import { SLUG_PATTERN, isReservedSlug } from "@/domain/business/reserved-slugs";
import { onlyDigits } from "@/shared/utils/format";
import type { FormState } from "@/shared/utils/form-state";
import { bool, str } from "@/modules/admin/actions/helpers";

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  if (!email || !password) return { error: "Informe e-mail e senha." };
  await connectDB();
  const user = await User.findOne({ email }).lean<{ _id: unknown; businessId: unknown; name: string; passwordHash: string }>();
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "E-mail ou senha incorretos." };
  }
  await createSession({ userId: String(user._id), businessId: String(user.businessId), name: user.name });
  redirect("/admin");
}

export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  const name = str(fd, "name");
  const businessName = str(fd, "businessName");
  const slug = str(fd, "slug").toLowerCase();
  const category = str(fd, "category") || "outro";
  const email = str(fd, "email").toLowerCase();
  const phone = onlyDigits(str(fd, "phone"));
  const password = str(fd, "password");
  const attends = bool(fd, "attends");

  if (!name || !businessName) return { error: "Preencha seu nome e o nome do negócio." };
  if (!SLUG_PATTERN.test(slug)) return { error: "Endereço: use 3 a 40 letras minúsculas, números ou hífen (sem hífen no início ou no fim)." };
  if (isReservedSlug(slug)) return { error: "Esse endereço é reservado pela plataforma. Escolha outro." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "E-mail inválido." };
  if (password.length < 8) return { error: "A senha precisa ter pelo menos 8 caracteres." };

  await connectDB();
  if (await Business.exists({ slug })) return { error: "Esse endereço já está em uso." };
  if (await User.exists({ email })) return { error: "Já existe uma conta com esse e-mail." };

  const business = await Business.create({ name: businessName, slug, category, phone });
  const user = await User.create({
    businessId: business._id,
    name,
    email,
    passwordHash: await bcrypt.hash(password, 10),
  });
  if (attends) {
    await Professional.create({
      businessId: business._id,
      userId: user._id,
      name,
      phone,
      weekly: defaultWeekly(),
    });
  }
  await createSession({ userId: String(user._id), businessId: String(business._id), name });
  redirect("/admin");
}

export async function logoutAction() {
  await destroySession();
  redirect("/admin/login");
}
