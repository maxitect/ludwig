"use server";

import { refresh } from "next/cache";
import { requireUser, setUserFlatDesk } from "@/lib/data/user";
import { flatDeskSchema } from "@/lib/forms/flat-desk";

export async function saveFlatDesk(input: unknown) {
  const user = await requireUser();
  const { flatDesk } = flatDeskSchema.parse(input);
  await setUserFlatDesk(user.id, flatDesk);
  refresh();
}
