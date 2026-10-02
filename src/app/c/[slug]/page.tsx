import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCustomerSession } from '@/lib/auth/session';
import { MenuClientView } from '@/components/menu/MenuClientView';

interface TenantPageProps {
  params: { slug: string };
  searchParams?: { table?: string };
}

export const dynamic = 'force-dynamic';

export default async function TenantPage({ params, searchParams }: TenantPageProps) {
  const cafe = await prisma.cafe.findUnique({
    where: { slug: params.slug },
    include: {
      categories: {
        orderBy: { sortOrder: 'asc' },
        include: {
          menuItems: {
            where: { isAvailable: true },
            orderBy: { createdAt: 'asc' },
          },
        },
      },
    },
  });

  if (!cafe) {
    notFound();
  }

  // Check if active customer session exists for this cafe
  const session = await getCustomerSession();
  const customerSession = session && session.cafeId === cafe.id ? session : null;

  return (
    <MenuClientView
      cafe={{
        id: cafe.id,
        slug: cafe.slug,
        name: cafe.name,
        tagline: cafe.tagline,
        totalTables: cafe.totalTables,
        taxRatePercent: cafe.taxRatePercent,
        categories: cafe.categories.map((cat) => ({
          id: cat.id,
          name: cat.name,
          sortOrder: cat.sortOrder,
          menuItems: cat.menuItems.map((item) => ({
            id: item.id,
            name: item.name,
            description: item.description,
            priceInPaise: item.priceInPaise,
            isVeg: item.isVeg,
            isAvailable: item.isAvailable,
            imageUrl: item.imageUrl,
            badge: item.badge,
            categoryId: item.categoryId,
          })),
        })),
      }}
      customerSession={customerSession}
      tableQueryParam={searchParams?.table}
    />
  );
}
