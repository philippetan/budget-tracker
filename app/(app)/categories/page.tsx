import { PlusIcon } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageHeader } from "@/components/app-shell/page-header";
import { CategoryActionsMenu } from "@/components/categories/category-actions-menu";
import { CategoryFormDialog } from "@/components/categories/category-form-dialog";
import { CategoryIcon } from "@/components/categories/category-icon";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { requireUserId } from "@/lib/auth/session";
import { getCategories, type CategoryWithUsage } from "@/lib/data/categories";
import type { TransactionType } from "@/lib/generated/prisma/enums";

/** Square tiles: two per row on phones, then as many as fit. */
const TILE_GRID =
  "grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]";

export default function CategoriesPage() {
  return (
    <>
      <PageHeader
        title="Categories"
        description="Organise your income and expenses with categories and icons."
        actions={
          <CategoryFormDialog
            trigger={
              <Button>
                <PlusIcon />
                Add category
              </Button>
            }
          />
        }
      />
      <Suspense fallback={<CategoriesSkeleton />}>
        <CategoriesContent />
      </Suspense>
    </>
  );
}

async function CategoriesContent() {
  await connection();
  const userId = await requireUserId();
  const categories = await getCategories(userId);

  const expense = categories.filter((c) => c.type === "EXPENSE");
  const income = categories.filter((c) => c.type === "INCOME");

  return (
    <Tabs defaultValue="EXPENSE" className="gap-6">
      <TabsList>
        <TabsTrigger value="EXPENSE">Expenses ({count(expense)})</TabsTrigger>
        <TabsTrigger value="INCOME">Income ({count(income)})</TabsTrigger>
      </TabsList>
      <TabsContent value="EXPENSE">
        <CategorySection categories={expense} type="EXPENSE" />
      </TabsContent>
      <TabsContent value="INCOME">
        <CategorySection categories={income} type="INCOME" />
      </TabsContent>
    </Tabs>
  );
}

/** Number of active (not archived) categories. */
function count(categories: CategoryWithUsage[]) {
  return categories.filter((c) => !c.archived).length;
}

function CategorySection({
  categories,
  type,
}: {
  categories: CategoryWithUsage[];
  type: TransactionType;
}) {
  const active = categories.filter((c) => !c.archived);
  const archived = categories.filter((c) => c.archived);

  return (
    <div className="flex flex-col gap-8">
      <div className={TILE_GRID}>
        {active.map((category) => (
          <CategoryCard key={category.id} category={category} />
        ))}
        <CategoryFormDialog
          defaultType={type}
          trigger={
            <button
              type="button"
              className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-3 text-center text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <PlusIcon className="size-5" />
              Add {type === "INCOME" ? "income" : "expense"} category
            </button>
          }
        />
      </div>

      {archived.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">
            Archived
          </h2>
          <div className={TILE_GRID}>
            {archived.map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function CategoryCard({ category }: { category: CategoryWithUsage }) {
  const used = category.transactionCount;

  return (
    <Card
      className={`relative aspect-square items-center justify-center gap-3 p-3 text-center ${category.archived ? "opacity-60" : ""}`}
    >
      <CategoryIcon
        icon={category.icon}
        color={category.color}
        className="size-12 [&_svg]:size-6"
      />
      <div className="flex w-full flex-col gap-0.5">
        <span className="line-clamp-2 font-medium wrap-break-word">
          {category.name}
        </span>
        <span className="text-xs text-muted-foreground">
          {used === 0
            ? "No transactions yet"
            : `${used} transaction${used === 1 ? "" : "s"}`}
        </span>
      </div>
      <div className="absolute top-2 right-2">
        <CategoryActionsMenu category={category} />
      </div>
    </Card>
  );
}

function CategoriesSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-9 w-56" />
      <div className={TILE_GRID}>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="aspect-square rounded-xl" />
        ))}
      </div>
    </div>
  );
}
