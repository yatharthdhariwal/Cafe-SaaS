import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { generateThemeStyles } from '@/lib/theme';
import type { Metadata } from 'next';

interface TenantLayoutProps {
  children: React.ReactNode;
  params: { slug: string };
}

export async function generateMetadata({ params }: TenantLayoutProps): Promise<Metadata> {
  const cafe = await prisma.cafe.findUnique({
    where: { slug: params.slug },
    select: { name: true, tagline: true },
  });

  if (!cafe) {
    return { title: 'Cafe Not Found' };
  }

  return {
    title: `${cafe.name} | Digital Ordering`,
    description: cafe.tagline || `Order directly from your table at ${cafe.name}.`,
  };
}

export default async function TenantLayout({ children, params }: TenantLayoutProps) {
  const cafe = await prisma.cafe.findUnique({
    where: { slug: params.slug },
  });

  if (!cafe) {
    notFound();
  }

  const themeStyles = generateThemeStyles({
    primaryColor: cafe.primaryColor,
    bgColor: cafe.bgColor,
    textColor: cafe.textColor,
    fontFamily: cafe.fontFamily,
    borderRadius: cafe.borderRadius,
  });

  return (
    <div
      style={{
        ...themeStyles,
        minHeight: '100vh',
        backgroundColor: 'var(--bg)',
        color: 'var(--text)',
        fontFamily: 'var(--font)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {children}
    </div>
  );
}
