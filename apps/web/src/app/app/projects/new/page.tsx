"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { EMPTY, ProjectForm } from "@/components/project-form";
import { api, unwrap } from "@/lib/api/client";
import { useMe } from "@/lib/session";

export default function NewProject() {
  const t = useTranslations("collab");
  const router = useRouter();
  const queries = useQueryClient();
  // Your own main field comes first, and with it the stages that suit your kind of work.
  const fieldId = useMe().profile!.fields[0]?.id;
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="title">{t("new-project")}</h1>
      <p className="mt-1 mb-6 text-muted">{t("new-text")}</p>
      <ProjectForm start={{ ...EMPTY, fieldId }} action={t("create")} onSave={async (body) => {
        const made = await unwrap(api.POST("/api/v1/projects", { body }));
        await queries.invalidateQueries({ queryKey: ["projects"] });
        router.push(`/app/projects/${made.id}`);
      }} />
    </div>
  );
}
