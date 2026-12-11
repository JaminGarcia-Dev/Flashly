import { create } from 'zustand';

import {
  ACADEMIC_REWARD_POINTS,
  UTSV_CAREERS,
  type AcademicPost,
  type NewAcademicComment,
  type NewAcademicPost,
} from '@/domain/academic-support';
import type { Unsubscribe } from '@/domain/ports';
import type { Student } from '@/domain/student';
import { services } from '@/infrastructure/container';

import { useNotifications } from './notifications-store';

type ClosePostInput = {
  post: AcademicPost;
  solved: boolean;
  deleteAfter: boolean;
  helper?: { uid: string; name: string };
  actor: Pick<Student, 'uid' | 'name' | 'photoUrl'>;
};

type AcademicState = {
  posts: AcademicPost[];
  loaded: boolean;
};

type AcademicActions = {
  start: () => Unsubscribe;
  createPost: (post: NewAcademicPost) => Promise<void>;
  closePost: (input: ClosePostInput) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  toggleLike: (post: AcademicPost, uid: string) => Promise<void>;
  addComment: (postId: string, comment: NewAcademicComment) => Promise<void>;
  deleteComment: (postId: string, commentId: string) => Promise<void>;
};

export const useAcademic = create<AcademicState & AcademicActions>()((set) => ({
  posts: [],
  loaded: false,

  start: () =>
    services.academic.observePosts(
      (posts) => set({ posts, loaded: true }),
      () => set({ loaded: true }),
    ),

  createPost: async (post) => {
    const postId = await services.academic.createPost(post);
    const careerName = UTSV_CAREERS[post.career]?.shortName ?? 'tu carrera';
    void useNotifications.getState().notify({
      kind: 'academic_post',
      career: post.career,
      targetId: typeof postId === 'string' && postId ? postId : undefined,
      actorId: post.authorId,
      actorName: post.authorName,
      actorAvatar: post.authorAvatar,
      title: `Solicitud de apoyo en ${careerName}`,
      body: `${post.authorName}: ${post.title.trim()}`,
      targetRoute: '/academic-support',
    });
  },

  closePost: async ({ post, solved, deleteAfter, helper, actor }) => {
    const validHelper = helper && helper.uid !== actor.uid ? helper : undefined;
    if (solved && validHelper) {
      await useNotifications.getState().notify({
        kind: 'academic_post',
        recipientId: validHelper.uid,
        career: post.career,
        actorId: actor.uid,
        actorName: actor.name,
        actorAvatar: actor.photoUrl,
        reaction: '🏆',
        targetId: deleteAfter ? validHelper.uid : post.id,
        title: '🏆 ¡Recompensa de Apoyo Escolar!',
        body: `${actor.name} reconoció tu ayuda en "${post.title.trim()}". Recibiste +${ACADEMIC_REWARD_POINTS} pts Mentor UTSV.`,
        targetRoute: '/(tabs)/profile',
      });
    }

    if (deleteAfter) {
      await services.academic.deletePost(post.id);
      void useNotifications.getState().purgeByTarget(post.id, 'academic_post');
      set((state) => ({ posts: state.posts.filter((p) => p.id !== post.id) }));
      return;
    }

    if (solved) {
      await services.academic.solvePost?.(post.id, validHelper?.uid);
      set((state) => ({
        posts: state.posts.map((p) =>
          p.id === post.id ? { ...p, solved: true, ...(validHelper?.uid ? { helperId: validHelper.uid } : {}) } : p,
        ),
      }));
    }
  },

  deletePost: async (postId) => {
    await services.academic.deletePost(postId);
    void useNotifications.getState().purgeByTarget(postId, 'academic_post');
    set((state) => ({ posts: state.posts.filter((p) => p.id !== postId) }));
  },

  toggleLike: async (post, uid) => {
    const liked = post.likes.includes(uid);
    await services.academic.toggleLike(post.id, uid, liked);
  },

  addComment: async (postId, comment) => {
    await services.academic.addComment(postId, comment);
  },

  deleteComment: async (postId, commentId) => {
    await services.academic.deleteComment(postId, commentId);
    set((state) => ({
      posts: state.posts.map((p) =>
        p.id === postId ? { ...p, commentsCount: Math.max(0, p.commentsCount - 1) } : p,
      ),
    }));
  },
}));
