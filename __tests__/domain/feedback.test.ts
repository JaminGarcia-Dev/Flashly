import {
  filterAcademicPosts,
  type AcademicPost,
} from '@/domain/academic-support';
import {
  FEEDBACK_QUICK_PRESETS,
  countPendingFeedback,
  feedbackDraftSchema,
  formatFeedbackSummaryText,
} from '@/domain/feedback';

describe('buzón de quejas y sugerencias KISS', () => {
  it('permite enviar en 2 toques usando un preset sin exigir texto adicional', () => {
    const parsed = feedbackDraftSchema.parse({
      category: 'bug',
      presetTopic: FEEDBACK_QUICK_PRESETS.bug[0],
      message: '',
    });
    expect(parsed.category).toBe('bug');
    expect(formatFeedbackSummaryText(parsed)).toBe(FEEDBACK_QUICK_PRESETS.bug[0]);
  });

  it('rechaza envíos vacíos sin preset ni descripción suficiente', () => {
    const res = feedbackDraftSchema.safeParse({
      category: 'suggestion',
      message: 'ok',
    });
    expect(res.success).toBe(false);
  });

  it('cuenta solo los elementos pendientes en el panel de admin', () => {
    expect(
      countPendingFeedback([
        { status: 'pending' },
        { status: 'replied' },
        { status: 'pending' },
        { status: 'resolved' },
      ]),
    ).toBe(2);
  });
});

describe('apoyo escolar inclusivo por espacios', () => {
  const posts: AcademicPost[] = [
    {
      id: '1',
      career: 'ti-software',
      type: 'duda',
      audience: 'general',
      title: 'Duda React',
      description: 'Hooks',
      authorId: 'u1',
      authorName: 'Ana',
      createdAt: 1,
      solved: false,
      likes: [],
      commentsCount: 0,
    },
    {
      id: '2',
      career: 'ti-software',
      type: 'proyecto',
      audience: 'mujeres',
      title: 'Mentoría Stem',
      description: 'Integradora',
      authorId: 'u2',
      authorName: 'Sofía',
      createdAt: 2,
      solved: false,
      likes: [],
      commentsCount: 0,
    },
    {
      id: '3',
      career: 'mecatronica',
      type: 'asesoria',
      audience: 'lgbtq',
      title: 'Grupo estudio PLC',
      description: 'Espacio seguro',
      authorId: 'u3',
      authorName: 'Alex',
      createdAt: 3,
      solved: false,
      likes: [],
      commentsCount: 0,
    },
  ];

  it('filtra por carrera y por espacio inclusivo seleccionado sin perder generales por defecto', () => {
    expect(filterAcademicPosts(posts, { career: 'all', audience: 'all' })).toHaveLength(3);
    expect(filterAcademicPosts(posts, { career: 'ti-software', audience: 'mujeres' }).map((p) => p.id)).toEqual(['2']);
    expect(filterAcademicPosts(posts, { career: 'all', audience: 'lgbtq' }).map((p) => p.id)).toEqual(['3']);
  });
});
