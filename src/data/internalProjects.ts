import { auth } from '../firebase';
import type { CatalogProject } from './partnerProjects';

export type FeaturedPriceLabelType =
  | 'giá niêm yết'
  | 'giá TTS'
  | 'giá vay'
  | 'giỏ ngân hàng'
  | 'giá TTTĐ';

export interface InternalFeaturedUnit {
  id: string;
  projectId: string;
  code: string;
  unitType: string;
  priceLabelType: FeaturedPriceLabelType;
  priceDisplay: string;
  note: string;
  updatedDate: string;
}

export interface InternalProjectNewsItem {
  id: string;
  projectId: string;
  title: string;
  date: string;
  sourceUrl: string;
}

export interface InternalProjectsPayload {
  updatedDate: string;
  sourceNote: string;
  memberProjects: CatalogProject[];
  featuredUnits: InternalFeaturedUnit[];
  projectNews: InternalProjectNewsItem[];
}

export interface InternalProjectsFetchResult {
  ok: boolean;
  data?: InternalProjectsPayload;
  error?: string;
}

/**
 * Layer 13 client loader: fetches internal-only projects, featured units, and project news
 * exclusively from the server-protected endpoint `/api/internal/projects`.
 * Never statically imports `server/data/internal-projects.json` so no member-only data
 * can ever leak into the public client bundle.
 */
export async function fetchInternalProjects(
  demoRole?: 'admin' | 'partner',
): Promise<InternalProjectsFetchResult> {
  try {
    const headers: Record<string, string> = {};
    const currentUser = auth.currentUser;
    if (currentUser) {
      try {
        const idToken = await currentUser.getIdToken();
        if (idToken) {
          headers.Authorization = `Bearer ${idToken}`;
        }
      } catch {
        // Fallback below if token unavailable in dev demo
      }
    }

    if (!headers.Authorization && demoRole && import.meta.env.DEV) {
      headers['X-Demo-Role'] = demoRole;
    }

    const res = await fetch('/api/internal/projects', {
      method: 'GET',
      headers,
      cache: 'no-store',
    });

    if (!res.ok) {
      let msg = 'Không thể tải dữ liệu dự án nội bộ.';
      try {
        const body = (await res.json()) as { error?: string };
        if (body?.error) msg = body.error;
      } catch {
        // keep default message
      }
      return { ok: false, error: msg };
    }

    const payload = (await res.json()) as InternalProjectsPayload;
    return {
      ok: true,
      data: {
        updatedDate: payload.updatedDate || '14/12/2026',
        sourceNote: payload.sourceNote || '',
        memberProjects: Array.isArray(payload.memberProjects) ? payload.memberProjects : [],
        featuredUnits: Array.isArray(payload.featuredUnits) ? payload.featuredUnits : [],
        projectNews: Array.isArray(payload.projectNews) ? payload.projectNews : [],
      },
    };
  } catch {
    return {
      ok: false,
      error: 'Không kết nối được tới máy chủ dữ liệu nội bộ.',
    };
  }
}
