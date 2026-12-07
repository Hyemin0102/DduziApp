import React, {
  useState,
  useCallback,
  useLayoutEffect,
  useRef,
  useEffect,
} from 'react';
import {
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Switch,
  TouchableOpacity,
  View,
  Dimensions,
  Linking,
  Modal,
  DeviceEventEmitter,
} from 'react-native';

const SCREEN_WIDTH = Dimensions.get('window').width;

const POST_IMAGE_GRID_PADDING = 12;
const POST_IMAGE_GRID_GAP = 4;
const POST_IMAGE_THUMB_SIZE =
  (SCREEN_WIDTH - POST_IMAGE_GRID_PADDING * 2 - POST_IMAGE_GRID_GAP * 2) / 3;

const URL_REGEX = /(https?:\/\/[^\s]+)/gi;

import {RouteProp, useRoute, useFocusEffect} from '@react-navigation/native';
import {supabase} from '@/lib/supabase';
import useCommonNavigation from '@/hooks/useCommonNavigation';
import {
  POST_ROUTES,
  PROJECTS_ROUTES,
  ROOT_ROUTES,
  TAB_ROUTES,
} from '@/constants/navigation.constant';
import {ProjectDetail, SimplePost} from '@/@types/database';
import Icon from 'react-native-vector-icons/Feather';
import LikeIcon from '@/assets/icons/like.svg';
import LikedIcon from '@/assets/icons/liked.svg';
import CommentIcon from '@/assets/icons/comments.svg';
import ActionSheetModal from '@/components/modal/ActionSheetModal';
import CalendarModal from '@/components/modal/CalendarModal';
import * as S from './ProjectDetailScreen.styles';
import KeyboardAvoid from '@/components/common/KeyboardAvoid';
import DocumentPicker from 'react-native-document-picker';
import {
  uploadPdf,
  getPdfNameFromUrl,
  removePdf,
  copyPdf,
  MAX_PDF_SIZE_BYTES,
} from '@/lib/uploadPdf';
import {thumbnailUrl as toThumbnailUrl} from '@/lib/imageTransform';
import {uploadImage, removeProjectThumbnail} from '@/lib/uploadImage';
import {launchImageLibrary, launchCamera} from 'react-native-image-picker';
import FastImage from 'react-native-fast-image';
import {trackEvent} from '@/lib/mixpanel';
import {getProjectDateLabel} from '@/lib/projectDate';
import {Text} from 'react-native';
import SaveIcon from '@/assets/icons/save.svg';
import SavedIcon from '@/assets/icons/saved.svg';
import BottomBannerAd from '@/components/common/BottomBannerAd';
import SavedCheckIcon from '@/assets/icons/saved_check.svg';
import {DRAWER_TAB_ENABLED} from '@/constants/feature.constant';
import {ProjectLinkedYarn, PublicUserNeedle} from '@/@types/database';
import {YarnProjectUsage, updateYarnUsage} from '@/lib/userYarns';
import {
  DrawerKind,
  fetchProjectDrawerItems,
  syncProjectDrawerLinks,
} from '@/lib/projectDrawerLinks';
import ProjectDrawerLinks from './ProjectDrawerLinks';
import ProjectGauges, {GaugeItem} from './ProjectGauges';
import {InfoGroup, InfoLabelRow, PressableRow} from './InfoGroup';
import SwipeDeleteRow from './SwipeDeleteRow';
import {
  GaugeDraft,
  addProjectGauges,
  deleteProjectGauge,
  fetchProjectGauges,
  updateProjectGauge,
} from '@/lib/projectGauges';
import {deleteProjects} from '@/lib/deleteProjects';

type RouteProps = RouteProp<
  {
    ProjectDetail: {
      projectId?: string;
      projectTitle?: string;
      mode?: 'view' | 'create';
    };
  },
  'ProjectDetail'
>;

// 저장 전 임시 로그
interface PendingLog {
  id: string;
  // 렌더링용 고정 key — id가 임시ID→실제 UUID로 바뀌어도 절대 변하지 않음 (안 그러면 입력창이 리마운트되며 포커스가 끊김)
  key: string;
  content: string;
  created_at?: string;
  isExisting: boolean;
  isEditable: boolean;
}

// 제목 입력창의 maxLength(1131행)와 동일한 값 — 복사본 제목도 이 길이를 넘지 않게 함
const MAX_TITLE_LENGTH = 50;

// 복사를 반복해도 "_복사_복사_복사..."처럼 계속 늘어나지 않도록,
// 이미 "_복사" 패턴으로 끝나면 숫자만 올리고 아니면 처음으로 "_복사"를 붙임.
// 붙인 결과가 MAX_TITLE_LENGTH를 넘으면 원본 부분을 잘라서 항상 제한 이내로 맞춤
function getCopyTitle(title: string): string {
  const match = title.match(/^(.*)_복사(\d*)$/);
  const base = match ? match[1] : title;
  const suffix = match
    ? `_복사${match[2] ? parseInt(match[2], 10) + 1 : 2}`
    : '_복사';
  const truncatedBase =
    base.length + suffix.length > MAX_TITLE_LENGTH
      ? base.slice(0, MAX_TITLE_LENGTH - suffix.length)
      : base;
  return `${truncatedBase}${suffix}`;
}

function checkDirty(
  original: OriginalValues | null,
  current: CurrentForm,
): boolean {
  if (!original) return true;
  return (
    original.title !== current.title ||
    original.content !== current.content ||
    original.yarnInfo !== current.yarnInfo ||
    original.needleInfo !== current.needleInfo ||
    original.patternInfo !== current.patternInfo ||
    original.patternUrl !== current.patternUrl ||
    original.formStatus !== current.formStatus ||
    original.formVisibility !== current.formVisibility ||
    original.formLikesEnabled !== current.formLikesEnabled ||
    original.formCommentsEnabled !== current.formCommentsEnabled ||
    original.thumbnailUrl !== current.thumbnailUrl ||
    original.startedAt !== current.startedAt ||
    original.completedAt !== current.completedAt ||
    current.pendingLogs.some(l => l.content.trim() !== '')
  );
}

interface OriginalValues {
  title: string;
  content: string;
  yarnInfo: string;
  needleInfo: string;
  patternInfo: string;
  patternUrl: string;
  formStatus: 'planned' | 'in_progress' | 'completed';
  formVisibility: 'public' | 'private';
  formLikesEnabled: boolean;
  formCommentsEnabled: boolean;
  thumbnailUrl: string;
  startedAt: string;
  completedAt: string;
}

interface CurrentForm {
  title: string;
  content: string;
  yarnInfo: string;
  needleInfo: string;
  patternInfo: string;
  patternUrl: string;
  formStatus: 'planned' | 'in_progress' | 'completed';
  formVisibility: 'public' | 'private';
  formLikesEnabled: boolean;
  formCommentsEnabled: boolean;
  thumbnailUrl: string;
  startedAt: string;
  completedAt: string;
  pendingLogs: PendingLog[];
}

function PostContentPreview({content}: {content: string}) {
  const [isTruncated, setIsTruncated] = useState(false);
  return (
    <>
      <S.PostContent numberOfLines={2}>{content}</S.PostContent>
      <S.PostContent
        style={{position: 'absolute', opacity: 0, pointerEvents: 'none'}}
        onTextLayout={e => setIsTruncated(e.nativeEvent.lines.length > 2)}>
        {content}
      </S.PostContent>
      {isTruncated && <S.PostMore>더보기</S.PostMore>}
    </>
  );
}

function PostImageCarousel({
  images,
}: {
  images: {id: string; image_url: string}[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const pageWidth = SCREEN_WIDTH - 36;
  return (
    <S.PostImageCarouselWrapper>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        snapToInterval={pageWidth}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={e =>
          setActiveIndex(Math.round(e.nativeEvent.contentOffset.x / pageWidth))
        }
        style={{height: 220}}>
        {images.map(img => (
          <S.PostImageWrapper key={img.id} width={pageWidth}>
            <S.PostImage
              source={{uri: toThumbnailUrl(img.image_url) ?? img.image_url}}
            />
          </S.PostImageWrapper>
        ))}
      </ScrollView>
      {images.length > 1 && (
        <S.PostImageCounter>
          {activeIndex + 1} / {images.length}
        </S.PostImageCounter>
      )}
    </S.PostImageCarouselWrapper>
  );
}

function renderTextWithLinks(text: string) {
  const parts = text.split(URL_REGEX);
  return (
    <S.InfoValue>
      {parts.map((part, i) =>
        URL_REGEX.test(part) ? (
          <S.Link key={i} onPress={() => Linking.openURL(part)}>
            {part}
          </S.Link>
        ) : (
          part
        ),
      )}
    </S.InfoValue>
  );
}

export default function ProjectDetailScreen() {
  const route = useRoute<RouteProps>();
  const {navigation, rootNavigation} = useCommonNavigation<any>();
  const projectId = route.params?.projectId;
  const isCreateMode = route.params?.mode === 'create' || !projectId;
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [posts, setPosts] = useState<SimplePost[]>([]);
  const [loading, setLoading] = useState(!isCreateMode);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaveLoading, setIsSaveLoading] = useState(false);
  const [showSaveToast, setShowSaveToast] = useState(false);
  const saveToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showPlannedToast, setShowPlannedToast] = useState(false);
  const plannedToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const showPlannedStatusToast = () => {
    setShowPlannedToast(true);
    if (plannedToastTimerRef.current)
      clearTimeout(plannedToastTimerRef.current);
    plannedToastTimerRef.current = setTimeout(
      () => setShowPlannedToast(false),
      2000,
    );
  };
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [pdfInfoVisible, setPdfInfoVisible] = useState(false);
  // 도안 > "+ 도안 추가하기" → 직접 입력 / PDF 첨부 선택
  const [patternAddMenuVisible, setPatternAddMenuVisible] = useState(false);
  const [visibilitySheetVisible, setVisibilitySheetVisible] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingPdf, setPendingPdf] = useState<{
    uri: string;
    name: string;
  } | null>(null);
  const [patternPdfName, setPatternPdfName] = useState('');
  const [isEditingPatternInfo, setIsEditingPatternInfo] = useState(false);
  // 실/바늘 직접 입력은 한 줄에 하나씩(yarn_info/needle_info에 줄바꿈으로 구분해 저장).
  // 지금 입력칸이 열린 줄 번호 — 기존 줄 수 이상이면 새 줄, null이면 입력 중 아님
  const [editingYarnLine, setEditingYarnLine] = useState<number | null>(null);
  const [editingNeedleLine, setEditingNeedleLine] = useState<number | null>(
    null,
  );
  const isEditingYarnInfo = editingYarnLine !== null;
  const isEditingNeedleInfo = editingNeedleLine !== null;
  const hasFetchedRef = useRef(false);
  const [focusedLogId, setFocusedLogId] = useState<string | null>(null);
  const [logInputHeights, setLogInputHeights] = useState<
    Record<string, number>
  >({});

  // ── 폼 필드
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [yarnInfo, setYarnInfo] = useState('');
  const [needleInfo, setNeedleInfo] = useState('');
  const [patternInfo, setPatternInfo] = useState('');
  const [patternUrl, setPatternUrl] = useState('');
  const [formStatus, setFormStatus] = useState<
    'planned' | 'in_progress' | 'completed'
  >('in_progress');
  const [formVisibility, setFormVisibility] = useState<'public' | 'private'>(
    'public',
  );
  const [formLikesEnabled, setFormLikesEnabled] = useState(true);
  const [formCommentsEnabled, setFormCommentsEnabled] = useState(true);
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [startedAt, setStartedAt] = useState('');

  const [completedAt, setCompletedAt] = useState('');
  const [pendingThumbnail, setPendingThumbnail] = useState<string | null>(null);

  // ── 캘린더 / 썸네일 UI 상태
  const [calendarMode, setCalendarMode] = useState<'single' | 'range'>(
    'single',
  );
  const [calendarTarget, setCalendarTarget] = useState<'started' | 'completed'>(
    'started',
  );
  const [showCalendar, setShowCalendar] = useState(false);
  const [showThumbnailSheet, setShowThumbnailSheet] = useState(false);
  const [showPostImagePicker, setShowPostImagePicker] = useState(false);

  const MAX_LENGTH_LOG = 5;
  const MAX_LENGTH_POST = 3;

  // ── 서랍장에서 연결한 실/바늘 (작성 모드에선 저장 전까지 화면 상태로만 보관)
  const [linkedYarns, setLinkedYarns] = useState<ProjectLinkedYarn[]>([]);
  const [linkedNeedles, setLinkedNeedles] = useState<PublicUserNeedle[]>([]);
  // 프로젝트 게이지 (작성 모드에선 저장 전까지 화면 상태로만 보관, id는 임시값)
  const [gauges, setGauges] = useState<GaugeItem[]>([]);

  // ── 뜨개 로그
  const [pendingLogs, setPendingLogs] = useState<PendingLog[]>([]);
  const [existingReadOnlyLogs, setExistingReadOnlyLogs] = useState<
    Array<{id: string; content: string; created_at: string}>
  >([]);

  useEffect(() => {
    return () => {
      if (saveToastTimerRef.current) clearTimeout(saveToastTimerRef.current);
      if (plannedToastTimerRef.current)
        clearTimeout(plannedToastTimerRef.current);
    };
  }, []);

  // ── dirty 감지
  const originalRef = useRef<OriginalValues | null>(null);
  // 폼을 채운 시점의 updated_at — 저장 시 그 사이 다른 곳에서 먼저 저장했는지 확인하는 용도
  const lastKnownUpdatedAtRef = useRef<string | null>(null);
  const [isDirty, setIsDirty] = useState(isCreateMode);
  const isDirtyRef = useRef(isDirty);
  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  const updateDirty = useCallback(
    (overrides: Partial<CurrentForm> = {}) => {
      const current: CurrentForm = {
        title,
        content,
        yarnInfo,
        needleInfo,
        patternInfo,
        patternUrl,
        formStatus,
        formVisibility,
        formLikesEnabled,
        formCommentsEnabled,
        thumbnailUrl,
        startedAt,
        completedAt,
        pendingLogs,
        ...overrides,
      };
      setIsDirty(checkDirty(originalRef.current, current));
    },
    [
      title,
      content,
      yarnInfo,
      needleInfo,
      patternInfo,
      patternUrl,
      formStatus,
      formVisibility,
      formLikesEnabled,
      formCommentsEnabled,
      thumbnailUrl,
      startedAt,
      completedAt,
      pendingLogs,
    ],
  );

  const setField = useCallback(
    <K extends keyof Omit<CurrentForm, 'pendingLogs'>>(
      key: K,
      value: Omit<CurrentForm, 'pendingLogs'>[K],
    ) => {
      const setters: Record<
        keyof Omit<CurrentForm, 'pendingLogs'>,
        (v: any) => void
      > = {
        title: setTitle,
        content: setContent,
        yarnInfo: setYarnInfo,
        needleInfo: setNeedleInfo,
        patternInfo: setPatternInfo,
        patternUrl: setPatternUrl,
        formStatus: setFormStatus,
        formVisibility: setFormVisibility,
        formLikesEnabled: setFormLikesEnabled,
        formCommentsEnabled: setFormCommentsEnabled,
        thumbnailUrl: setThumbnailUrl,
        startedAt: setStartedAt,
        completedAt: setCompletedAt,
      };
      setters[key](value);
      updateDirty({[key]: value});
    },
    [updateDirty],
  );

  // 로그 내용 수정 — 디바운스로 자동 UPDATE
  const updatePendingLog = useCallback((id: string, text: string) => {
    setPendingLogs(prev =>
      prev.map(l => (l.id === id ? {...l, content: text} : l)),
    );
  }, []);

  const addPendingLog = useCallback(() => {
    const tempId = Date.now().toString();
    setPendingLogs(prev => [
      {
        id: tempId,
        key: tempId,
        content: '',
        isExisting: false,
        isEditable: true,
      },
      ...prev,
    ]);
    trackEvent('knitting_log_added', {project_id: projectId});
  }, [projectId]);

  const handleAddPostPress = useCallback(() => {
    navigation.navigate(POST_ROUTES.CREATE_POST_FOR_PROJECT, {
      projectId,
      projectTitle: project?.title,
    });
  }, [navigation, projectId, project?.title]);

  const removePendingLog = useCallback((log: PendingLog) => {
    Alert.alert('로그 삭제', '이 로그를 삭제할까요?', [
      {text: '취소', style: 'cancel'},
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          // 낙관적 업데이트
          setPendingLogs(prev => prev.filter(l => l.id !== log.id));

          if (log.isExisting) {
            const {error} = await supabase
              .from('knitting_logs')
              .delete()
              .eq('id', log.id);

            if (error) {
              // 실패 시 롤백
              setPendingLogs(prev => [log, ...prev]);
              Alert.alert('오류', '로그 삭제에 실패했습니다.');
            }
          }
        },
      },
    ]);
  }, []);

  useEffect(() => {
    const newLogs = pendingLogs.filter(
      l => l.isEditable && !l.isExisting && l.content.trim(),
    );
    const existingLogs = pendingLogs.filter(
      l => l.isEditable && l.isExisting && l.content.trim(),
    );
    if (!newLogs.length && !existingLogs.length) return;

    const timer = setTimeout(async () => {
      // 새 로그 INSERT
      if (newLogs.length && projectId) {
        await Promise.all(
          newLogs.map(async l => {
            const {data, error} = await supabase
              .from('knitting_logs')
              .insert({project_id: projectId, content: l.content.trim()})
              .select('id')
              .single();
            if (!error && data) {
              // 임시 ID를 실제 UUID로 교체
              setPendingLogs(prev =>
                prev.map(p =>
                  p.id === l.id ? {...p, id: data.id, isExisting: true} : p,
                ),
              );
            }
          }),
        );
      }
      // 기존 로그 UPDATE
      if (existingLogs.length) {
        await Promise.all(
          existingLogs.map(l =>
            supabase
              .from('knitting_logs')
              .update({content: l.content.trim()})
              .eq('id', l.id),
          ),
        );
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [pendingLogs, projectId]);

  // ── populateForm
  const populateForm = useCallback((p: ProjectDetail) => {
    const values: OriginalValues = {
      title: p.title || '',
      content: p.content || '',
      yarnInfo: p.yarn_info || '',
      needleInfo: p.needle_info || '',
      patternInfo: p.pattern_info || '',
      patternUrl: p.pattern_url || '',
      formStatus: p.status || 'in_progress',
      formVisibility: p.visibility || 'private',
      formLikesEnabled: p.likes_enabled ?? true,
      formCommentsEnabled: p.comments_enabled ?? true,
      thumbnailUrl: p.thumbnail_url || '',
      startedAt: p.started_at || '',
      completedAt: p.completed_at || '',
    };
    originalRef.current = values;
    lastKnownUpdatedAtRef.current = p.updated_at;
    setTitle(values.title);
    setContent(values.content);
    setYarnInfo(values.yarnInfo);
    setNeedleInfo(values.needleInfo);
    setPatternInfo(values.patternInfo);
    setPatternUrl(values.patternUrl);
    setFormStatus(values.formStatus);
    setFormLikesEnabled(values.formLikesEnabled);
    setFormCommentsEnabled(values.formCommentsEnabled);
    setFormVisibility(values.formVisibility);
    setThumbnailUrl(values.thumbnailUrl);
    setStartedAt(values.startedAt);
    setCompletedAt(values.completedAt);
    setPatternPdfName(p.pattern_pdf_name || '');
    setPendingPdf(null);
    setPendingThumbnail(null);
    setIsDirty(false);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const logs = p.knitting_logs || [];

    const unified: PendingLog[] = logs
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )
      .map(l => {
        const d = new Date(l.created_at);
        d.setHours(0, 0, 0, 0);
        const isToday = d.getTime() === today.getTime();
        return {
          id: l.id,
          key: l.id,
          content: l.content,
          created_at: l.created_at,
          isExisting: true,
          isEditable: isToday, // 오늘만 편집 가능
        };
      });

    setPendingLogs(unified);
  }, []);

  // 오늘 로그가 이미 있는지 (pendingLogs 중 isExisting인 것)
  const hasTodayLog = pendingLogs.some(l => l.isEditable);

  // ── 헤더
  const handleSaveRef = useRef<() => void>(() => {});

  // ── 현재 로그인 유저 id (생성/수정 모드 공통)
  useEffect(() => {
    supabase.auth.getUser().then(({data: {user}}) => {
      setCurrentUserId(user?.id || null);
    });
  }, []);

  // ── fetch
  // 게시물 목록의 좋아요/댓글 카운트+좋아요 여부를 배치 조회해서 머지
  // (게시물당 쿼리 날리면 N+1이라 post_id in (...)으로 한 번씩만, Home.tsx와 동일 패턴)
  const attachLikesAndComments = async (
    posts: SimplePost[],
  ): Promise<SimplePost[]> => {
    if (posts.length === 0) return posts;
    const postIds = posts.map(p => p.id);
    const {
      data: {user},
    } = await supabase.auth.getUser();

    const [{data: likesData}, {data: commentsData}] = await Promise.all([
      supabase.from('likes').select('post_id, user_id').in('post_id', postIds),
      supabase.from('comments').select('post_id').in('post_id', postIds),
    ]);

    const likesCountMap: Record<string, number> = {};
    const likedPostIds = new Set<string>();
    (likesData || []).forEach((l: any) => {
      likesCountMap[l.post_id] = (likesCountMap[l.post_id] || 0) + 1;
      if (user && l.user_id === user.id) likedPostIds.add(l.post_id);
    });

    const commentsCountMap: Record<string, number> = {};
    (commentsData || []).forEach((c: any) => {
      commentsCountMap[c.post_id] = (commentsCountMap[c.post_id] || 0) + 1;
    });

    return posts.map(p => ({
      ...p,
      likes_count: likesCountMap[p.id] || 0,
      is_liked: likedPostIds.has(p.id),
      comments_count: commentsCountMap[p.id] || 0,
    }));
  };

  const fetchData = useCallback(async () => {
    if (!hasFetchedRef.current) setLoading(true); // 최초만
    try {
      const {data: projectData, error: projectError} = await supabase
        .from('projects')
        .select(
          `id, user_id, title, content, yarn_info, needle_info,
           pattern_info, pattern_url, pattern_pdf_name, is_completed, status, visibility,
           likes_enabled, comments_enabled,
           thumbnail_url, started_at, completed_at,
           created_at, updated_at,
           knitting_logs ( id, project_id, content, created_at )`,
        )
        .eq('id', projectId)
        .single();
      if (projectError) throw projectError;
      const p = projectData as ProjectDetail;
      setProject(p);
      // 저장하지 않은 변경사항이 있으면 폼은 덮어쓰지 않음 (다른 화면 다녀온 뒤 입력 유지)
      if (!isDirtyRef.current) {
        populateForm(p);
      }

      const {data: postsData, error: postsError} = await supabase
        .from('posts')
        .select(
          `id, user_id, project_id, content, created_at, updated_at,
           post_images ( id, post_id, image_url, display_order )`,
        )
        .eq('project_id', projectId)
        .order('created_at', {ascending: false});
      if (postsError) throw postsError;
      setPosts(await attachLikesAndComments((postsData as SimplePost[]) || []));
      hasFetchedRef.current = true;
    } catch (error) {
      console.error('프로젝트 상세 조회 실패:', error);
      Alert.alert('오류', '프로젝트 정보를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, [projectId, populateForm, currentUserId]);

  useFocusEffect(
    useCallback(() => {
      if (!isCreateMode && projectId) {
        fetchData();
      }
    }, [projectId, isCreateMode, fetchData]),
  );

  useEffect(() => {
    hasFetchedRef.current = false;
  }, [projectId]);

  // 연결된 실/바늘 — 서랍장 상세에서 수정/삭제하거나 새로 추가하고 돌아왔을 때도 반영되도록 포커스마다 조회
  const loadDrawerItems = useCallback(async () => {
    if (!DRAWER_TAB_ENABLED || isCreateMode || !projectId) return;
    try {
      const {yarns, needles} = await fetchProjectDrawerItems(projectId);
      setLinkedYarns(yarns);
      setLinkedNeedles(needles);
    } catch (e) {
      console.error('프로젝트 실/바늘 조회 실패:', e);
    }
  }, [isCreateMode, projectId]);

  useFocusEffect(
    useCallback(() => {
      loadDrawerItems();
    }, [loadDrawerItems]),
  );

  const loadGauges = useCallback(async () => {
    if (!DRAWER_TAB_ENABLED || isCreateMode || !projectId) return;
    try {
      setGauges(await fetchProjectGauges(projectId));
    } catch (e) {
      console.error('프로젝트 게이지 조회 실패:', e);
    }
  }, [isCreateMode, projectId]);

  useEffect(() => {
    loadGauges();
  }, [loadGauges]);

  // 게이지 추가/수정/삭제 — 기존 프로젝트는 바로 DB 반영, 작성 모드는 저장 직후 일괄 추가
  const handleGaugeSave = useCallback(
    async (id: string | null, gauge: GaugeDraft) => {
      if (isCreateMode || !projectId) {
        setGauges(prev =>
          id
            ? prev.map(g => (g.id === id ? {...g, ...gauge} : g))
            : [...prev, {...gauge, id: `temp-${Date.now()}`}],
        );
        return;
      }
      if (id) await updateProjectGauge(id, gauge);
      else await addProjectGauges(projectId, [gauge]);
      await loadGauges();
    },
    [isCreateMode, projectId, loadGauges],
  );

  const handleGaugeDelete = useCallback(
    async (id: string) => {
      if (isCreateMode || !projectId) {
        setGauges(prev => prev.filter(g => g.id !== id));
        return;
      }
      await deleteProjectGauge(id);
      await loadGauges();
    },
    [isCreateMode, projectId, loadGauges],
  );

  const handleDrawerSelection = useCallback(
    (kind: DrawerKind) =>
      async (
        ids: string[],
        items: (ProjectLinkedYarn | PublicUserNeedle)[],
      ) => {
        if (isCreateMode || !projectId) {
          // 작성 모드: 프로젝트 저장 직후 연결 (이미 입력한 사용량은 유지)
          if (kind === 'yarn') {
            setLinkedYarns(
              (items as ProjectLinkedYarn[]).map(y => ({
                ...y,
                used_grams:
                  linkedYarns.find(prev => prev.id === y.id)?.used_grams ??
                  null,
                purpose_tags:
                  linkedYarns.find(prev => prev.id === y.id)?.purpose_tags ??
                  [],
              })),
            );
          } else setLinkedNeedles(items as PublicUserNeedle[]);
          return;
        }
        const previousIds = (kind === 'yarn' ? linkedYarns : linkedNeedles).map(
          i => i.id,
        );
        await syncProjectDrawerLinks(kind, projectId, previousIds, ids);
        await loadDrawerItems();
      },
    [isCreateMode, projectId, linkedYarns, linkedNeedles, loadDrawerItems],
  );

  // 실 용도/사용량 저장 — 작성 모드면 화면 상태에만 두고 프로젝트 저장 직후 반영
  const handleYarnUsage = useCallback(
    async (yarnId: string, usage: YarnProjectUsage) => {
      if (isCreateMode || !projectId) {
        setLinkedYarns(prev =>
          prev.map(y =>
            y.id === yarnId
              ? {
                  ...y,
                  used_grams: usage.usedGrams,
                  purpose_tags: usage.purposeTags,
                }
              : y,
          ),
        );
        return;
      }
      await updateYarnUsage(yarnId, projectId, usage);
      await loadDrawerItems();
    },
    [isCreateMode, projectId, loadDrawerItems],
  );

  // ── 저장
  const handleSave = useCallback(async () => {
    if (!title.trim()) {
      Alert.alert('알림', '프로젝트 제목을 입력해주세요.');
      return;
    }
    setIsSubmitting(true);
    try {
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(
        today.getMonth() + 1,
      ).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      const finalCompletedAt =
        formStatus === 'completed' ? completedAt || todayStr : null;
      // 예정 상태는 아직 안 시작한 거라 시작일을 자동으로 채우면 안 됨(DB 컬럼 기본값도 우회해야
      // 하므로 명시적으로 null을 보냄 — 컬럼을 생략하면 DEFAULT current_date가 적용돼버림)
      const finalStartedAt =
        formStatus === 'planned' ? null : startedAt || todayStr;

      // 썸네일 업로드
      let finalThumbnailUrl = thumbnailUrl;
      if (pendingThumbnail) {
        const uploaded = await uploadImage(
          pendingThumbnail,
          'post-images',
          `project-thumbnails/${currentUserId}`,
        );
        if (uploaded) finalThumbnailUrl = uploaded;
        setPendingThumbnail(null);
      }

      // pendingPdf가 있으면 저장 시점에 업로드
      const didUploadPdf = Boolean(pendingPdf);
      let finalPatternUrl = patternUrl;
      let finalPatternPdfName = patternPdfName;
      if (pendingPdf) {
        const url = await uploadPdf(
          pendingPdf.uri,
          currentUserId || 'unknown',
          pendingPdf.name,
        );
        if (!url) throw new Error('PDF 업로드에 실패했습니다.');
        finalPatternUrl = url;
        finalPatternPdfName = pendingPdf.name;
        setPendingPdf(null);
        setPatternPdfName(pendingPdf.name);
        setField('patternUrl', url);
      } else if (!patternUrl) {
        // X로 삭제한 경우 이름도 함께 제거
        finalPatternPdfName = '';
      }

      const {
        data: {user},
      } = await supabase.auth.getUser();
      if (!user) {
        Alert.alert('알림', '로그인이 필요합니다.');
        return;
      }

      let currentProjectId: string;

      if (isCreateMode) {
        const {data: newProject, error} = await supabase
          .from('projects')
          .insert({
            user_id: user.id,
            title: title.trim(),
            content: content.trim() || null,
            yarn_info: yarnInfo.trim() || null,
            needle_info: needleInfo.trim() || null,
            pattern_info: patternInfo.trim() || null,
            pattern_url: finalPatternUrl.trim() || null,
            pattern_pdf_name: finalPatternPdfName.trim() || null,
            status: formStatus,
            visibility: formVisibility,
            likes_enabled: formLikesEnabled,
            comments_enabled: formCommentsEnabled,
            thumbnail_url: finalThumbnailUrl || null,
            started_at: finalStartedAt,
            completed_at: finalCompletedAt,
          })
          .select()
          .single();
        if (error) throw new Error('프로젝트 생성에 실패했습니다.');
        currentProjectId = newProject.id;
        trackEvent('project_created', {project_id: currentProjectId});
        // 작성 중에 고른 서랍장 실/바늘 연결 (실패해도 프로젝트 저장은 유지)
        try {
          await syncProjectDrawerLinks(
            'yarn',
            currentProjectId,
            [],
            linkedYarns.map(y => y.id),
          );
          await syncProjectDrawerLinks(
            'needle',
            currentProjectId,
            [],
            linkedNeedles.map(n => n.id),
          );
          await addProjectGauges(
            currentProjectId,
            gauges.map(({stitches, rows, needle_mm, pattern}) => ({
              stitches,
              rows,
              needle_mm,
              pattern,
            })),
          );
          for (const y of linkedYarns) {
            if (y.used_grams != null || y.purpose_tags?.length) {
              await updateYarnUsage(y.id, currentProjectId, {
                usedGrams: y.used_grams ?? null,
                purposeTags: y.purpose_tags ?? [],
              });
            }
          }
        } catch (linkError) {
          console.error('프로젝트 실/바늘 연결 실패:', linkError);
        }
        // 프로젝트 2번째 저장 완료 등 조건을 지금 막 채웠을 수 있으니 바로 체크
        DeviceEventEmitter.emit('checkSupportModal');
      } else {
        // 폼을 채운 시점(updated_at) 이후로 다른 곳에서 먼저 저장했으면 0행이 반영되고
        // .single()이 에러(PGRST116)를 던짐 — 낡은 값으로 덮어쓰는 걸 방지
        const {error} = await supabase
          .from('projects')
          .update({
            title: title.trim(),
            content: content.trim() || null,
            yarn_info: yarnInfo.trim() || null,
            needle_info: needleInfo.trim() || null,
            pattern_info: patternInfo.trim() || null,
            pattern_url: finalPatternUrl.trim() || null,
            pattern_pdf_name: finalPatternPdfName.trim() || null,
            status: formStatus,
            visibility: formVisibility,
            likes_enabled: formLikesEnabled,
            comments_enabled: formCommentsEnabled,
            thumbnail_url: finalThumbnailUrl || null,
            started_at: finalStartedAt,
            completed_at: finalCompletedAt,
            updated_at: new Date().toISOString(),
          })
          .eq('id', projectId!)
          .eq('updated_at', lastKnownUpdatedAtRef.current)
          .select('id')
          .single();
        if (error) {
          if (error.code === 'PGRST116') throw new Error('CONFLICT');
          throw new Error('프로젝트 수정에 실패했습니다.');
        }
        currentProjectId = projectId!;
        if (project?.status !== 'completed' && formStatus === 'completed') {
          trackEvent('project_completed', {project_id: currentProjectId});
        }
      }

      if (didUploadPdf) {
        trackEvent('pattern_pdf_uploaded', {project_id: currentProjectId});
      }

      // 기존에 저장돼있던 PDF가 교체/제거됐으면 버킷에 남은 이전 파일 삭제
      const previousPatternUrl = originalRef.current?.patternUrl;
      if (previousPatternUrl && previousPatternUrl !== finalPatternUrl) {
        removePdf(previousPatternUrl);
      }

      // 기존에 저장돼있던 대표이미지가 교체/제거됐으면 버킷에 남은 이전 파일 삭제
      const previousThumbnailUrl = originalRef.current?.thumbnailUrl;
      if (previousThumbnailUrl && previousThumbnailUrl !== finalThumbnailUrl) {
        removeProjectThumbnail(previousThumbnailUrl);
      }

      if (isCreateMode) {
        Alert.alert('성공', '프로젝트가 작성되었습니다!', [
          {
            text: '확인',
            onPress: () =>
              navigation.replace(PROJECTS_ROUTES.PROJECT_DETAIL, {
                projectId: currentProjectId,
                projectTitle: title.trim(),
              }),
          },
        ]);
      } else {
        await fetchData();
        Alert.alert('성공', '저장되었습니다.', [
          {text: '확인', onPress: () => navigation.goBack()},
        ]);
      }
    } catch (error) {
      if (error instanceof Error && error.message === 'CONFLICT') {
        isDirtyRef.current = false;
        setIsDirty(false);
        await fetchData();
        Alert.alert(
          '알림',
          '다른 곳에서 먼저 저장되어 내용이 변경됐어요. 최신 내용으로 새로고침했어요.',
        );
        return;
      }
      console.error('프로젝트 저장 실패:', error);
      Alert.alert('오류', '저장에 실패했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  }, [
    title,
    content,
    yarnInfo,
    needleInfo,
    patternInfo,
    patternUrl,
    patternPdfName,
    pendingPdf,
    pendingThumbnail,
    thumbnailUrl,
    startedAt,
    completedAt,
    currentUserId,
    formStatus,
    formVisibility,
    formLikesEnabled,
    formCommentsEnabled,
    isCreateMode,
    projectId,
    navigation,
    fetchData,
    project?.status,
    setField,
    linkedYarns,
    linkedNeedles,
    gauges,
  ]);

  handleSaveRef.current = handleSave;

  // ── 복사 (뜨개 정보만 유지, 나머지는 초기화된 새 프로젝트 생성)
  const handleCopyProject = async () => {
    if (!project || !currentUserId) return;
    setShowActionSheet(false);
    setIsCopying(true);
    try {
      let copiedPatternUrl: string | null = null;
      if (project.pattern_url) {
        copiedPatternUrl = await copyPdf(project.pattern_url, currentUserId);
        if (!copiedPatternUrl) throw new Error('패턴 PDF 복사에 실패했습니다.');
      }

      const {data: newProject, error} = await supabase
        .from('projects')
        .insert({
          user_id: currentUserId,
          title: getCopyTitle(project.title),
          yarn_info: project.yarn_info ?? null,
          needle_info: project.needle_info ?? null,
          pattern_info: project.pattern_info ?? null,
          pattern_url: copiedPatternUrl,
          pattern_pdf_name: copiedPatternUrl
            ? project.pattern_pdf_name ?? null
            : null,
          content: null,
          thumbnail_url: null,
          status: 'in_progress',
          visibility: 'private',
        })
        .select('id, title')
        .single();
      if (error) throw error;

      trackEvent('project_copied', {
        project_id: projectId,
        new_project_id: newProject.id,
      });
      DeviceEventEmitter.emit('projectCreated', {projectId: newProject.id});
      // 복사도 프로젝트 수를 늘리는 거라 동일하게 체크
      DeviceEventEmitter.emit('checkSupportModal');
      navigation.navigate(PROJECTS_ROUTES.PROJECT_DETAIL, {
        projectId: newProject.id,
        projectTitle: newProject.title,
      });
    } catch (error) {
      console.error('❌ 프로젝트 복사 실패:', error);
      Alert.alert('오류', '프로젝트 복사에 실패했습니다.');
    } finally {
      setIsCopying(false);
    }
  };

  // ── 삭제
  const handleDeleteProject = () => {
    setShowActionSheet(false);
    Alert.alert(
      '프로젝트 삭제',
      '프로젝트와 관련 게시물이 모두 삭제됩니다. 계속하시겠습니까?',
      [
        {text: '취소', style: 'cancel'},
        {
          text: '삭제',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsDeleting(true);
              // 게시물/이미지/로그/대표이미지/PDF까지 정리 (프로젝트 목록 다중 삭제와 공통)
              await deleteProjects([projectId!]);

              Alert.alert('삭제 완료', '프로젝트가 삭제되었습니다.', [
                {text: '확인', onPress: () => navigation.goBack()},
              ]);
            } catch {
              Alert.alert('오류', '프로젝트 삭제에 실패했습니다.');
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ],
    );
  };

  const isMyProject = project?.user_id === currentUserId;

  //내 프로젝트거나 생성 모드일때
  const canEdit = isCreateMode || isMyProject;

  // 공개 설정 줄의 둘째 줄 — 공개면 좋아요/댓글 허용 상태, 비공개면 의미 설명
  const visibilitySub =
    formVisibility === 'private'
      ? '다른 사람에게 보이지 않아요'
      : formLikesEnabled && formCommentsEnabled
      ? '좋아요 · 댓글 허용'
      : formLikesEnabled
      ? '좋아요만 허용'
      : formCommentsEnabled
      ? '댓글만 허용'
      : '좋아요 · 댓글 꺼짐';

  const hasKnitInfo =
    !!yarnInfo ||
    !!needleInfo ||
    !!patternInfo ||
    linkedYarns.length > 0 ||
    linkedNeedles.length > 0 ||
    gauges.length > 0;

  // 대표이미지가 없으면 가장 먼저 올린 게시물의 첫 사진으로 대체
  const fallbackThumbnailUrl = (() => {
    if (posts.length === 0) return null;
    const firstPost = [...posts].sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    )[0];
    const firstImage = [...(firstPost.post_images || [])].sort(
      (a, b) => a.display_order - b.display_order,
    )[0];
    return firstImage?.image_url ?? null;
  })();

  // ── 뜨개함 저장 여부 (조회 모드)
  useEffect(() => {
    const checkSaved = async () => {
      if (!currentUserId || !project?.id) {
        setIsSaved(false);
        return;
      }
      const {data} = await supabase
        .from('saved_projects')
        .select('id')
        .eq('user_id', currentUserId)
        .eq('project_id', project.id)
        .maybeSingle();
      setIsSaved(!!data);
    };
    checkSaved();
  }, [currentUserId, project?.id]);

  const handleToggleSave = async () => {
    if (!currentUserId || !project?.id || isSaveLoading) return;
    setIsSaveLoading(true);
    try {
      if (isSaved) {
        await supabase
          .from('saved_projects')
          .delete()
          .eq('user_id', currentUserId)
          .eq('project_id', project.id);
        setIsSaved(false);
        trackEvent('project_unsaved', {project_id: project.id});
      } else {
        await supabase
          .from('saved_projects')
          .insert({user_id: currentUserId, project_id: project.id});
        setIsSaved(true);
        trackEvent('project_saved', {project_id: project.id});

        setShowSaveToast(true);
        if (saveToastTimerRef.current) clearTimeout(saveToastTimerRef.current);
        saveToastTimerRef.current = setTimeout(
          () => setShowSaveToast(false),
          3000,
        );
      }
    } catch (error) {
      console.error('❌ 뜨개함 저장 실패:', error);
      Alert.alert('오류', '뜨개함 저장 중 문제가 발생했습니다.');
    } finally {
      setIsSaveLoading(false);
    }
  };

  const handleGoToSavedProjects = () => {
    setShowSaveToast(false);
    if (saveToastTimerRef.current) clearTimeout(saveToastTimerRef.current);
    rootNavigation.navigate(ROOT_ROUTES.TAB_NAVIGATOR, {
      screen: TAB_ROUTES.PROJECTS_TAB,
      params: {
        screen: PROJECTS_ROUTES.PROJECTS_MAIN,
        params: {initialTab: 'saved'},
      },
    });
  };

  // ── 헤더 우측 버튼 (편집중엔 완료)
  useLayoutEffect(() => {
    if (isDirty) {
      navigation.setOptions({
        headerRight: () => (
          <TouchableOpacity
            onPress={() => handleSaveRef.current()}
            disabled={isSubmitting}
            style={{paddingHorizontal: 4}}>
            <S.SubmitText>{isSubmitting ? '저장 중...' : '완료'}</S.SubmitText>
          </TouchableOpacity>
        ),
      });
    } else {
      navigation.setOptions({
        headerRight: undefined,
      });
    }
  }, [isDirty, isSubmitting, isCreateMode, project, navigation]);

  const handlePickPdf = async () => {
    try {
      const result = await DocumentPicker.pickSingle({
        type: DocumentPicker.types.pdf,
        copyTo: 'cachesDirectory',
      });

      if (!result.uri) return;
      if (result.size && result.size > MAX_PDF_SIZE_BYTES) {
        Alert.alert('알림', 'PDF 파일은 20MB 이하만 업로드할 수 있어요.');
        return;
      }
      // 안드로이드의 content:// URI는 fetch()로 못 읽어서(status 0 에러) cachesDirectory로
      // 복사된 file:// 경로(fileCopyUri)를 사용
      const fileUri = result.fileCopyUri ?? result.uri;
      setPendingPdf({uri: fileUri, name: result.name ?? 'document.pdf'});
      setIsDirty(true);
    } catch (e: any) {
      if (!DocumentPicker.isCancel(e)) {
        Alert.alert('오류', 'PDF 파일을 선택하는 중 오류가 발생했어요.');
      }
    }
  };

  const handleRemovePdf = () => {
    Alert.alert('PDF 삭제', '첨부한 도안 PDF를 삭제할까요?', [
      {text: '취소', style: 'cancel'},
      {
        text: '삭제',
        style: 'destructive',
        onPress: () => {
          setPendingPdf(null);
          setField('patternUrl', '');
        },
      },
    ]);
  };

  // ── 썸네일 핸들러
  const handlePickThumbnailFromGallery = async () => {
    setShowThumbnailSheet(false);
    const result = await launchImageLibrary({mediaType: 'photo', quality: 0.8});
    if (result.assets?.[0]?.uri) {
      setPendingThumbnail(result.assets[0].uri);
      updateDirty({thumbnailUrl: result.assets[0].uri});
      setIsDirty(true);
    }
  };

  const handlePickThumbnailFromCamera = async () => {
    setShowThumbnailSheet(false);
    const result = await launchCamera({mediaType: 'photo', quality: 0.8});
    if (result.assets?.[0]?.uri) {
      setPendingThumbnail(result.assets[0].uri);
      setIsDirty(true);
    }
  };

  const handlePickThumbnailFromPost = (imageUrl: string) => {
    setShowPostImagePicker(false);
    setThumbnailUrl(imageUrl);
    setPendingThumbnail(null);
    updateDirty({thumbnailUrl: imageUrl});
  };

  const handleRemoveThumbnail = () => {
    setShowThumbnailSheet(false);
    setPendingThumbnail(null);
    setField('thumbnailUrl', '');
  };

  // ── 캘린더 핸들러
  const openCalendar = (target: 'started' | 'completed') => {
    setCalendarTarget(target);
    setCalendarMode(formStatus === 'completed' ? 'range' : 'single');
    setShowCalendar(true);
  };

  const handleCalendarConfirm = ({
    date,
    startDate,
    endDate,
  }: {
    date?: string;
    startDate?: string;
    endDate?: string;
  }) => {
    setShowCalendar(false);
    if (calendarMode === 'single') {
      setField('startedAt', date ?? '');
    } else {
      setField('startedAt', startDate ?? '');
      setField('completedAt', endDate ?? '');
    }
  };

  // 날짜 표시 포맷
  const formatDateDisplay = (d: string, fallback = '날짜 선택') => {
    if (!d) return fallback;
    const [y, m, day] = d.split('-');
    return `${y}.${parseInt(m)}.${parseInt(day)}`;
  };

  const todayDisplay = (() => {
    const now = new Date();
    return `${now.getFullYear()}.${now.getMonth() + 1}.${now.getDate()}`;
  })();

  // 게시물 이미지 목록 (썸네일 선택용)
  const allPostImages = posts.flatMap(p =>
    p.post_images.map(img => img.image_url),
  );
  // 3개씩 행으로 나눠서, 꽉 찬 행은 가운데 정렬(잔여 오차 상쇄)하고
  // 마지막에 3개가 안 채워진 행은 왼쪽 정렬되도록 함
  const postImageRows: string[][] = [];
  for (let i = 0; i < allPostImages.length; i += 3) {
    postImageRows.push(allPostImages.slice(i, i + 3));
  }

  if (loading) {
    return (
      <S.Container>
        <ActivityIndicator
          size="large"
          color="#191919"
          style={{marginTop: 20}}
        />
      </S.Container>
    );
  }

  if (!isCreateMode && !project) {
    return (
      <S.Center>
        <S.EmptyText>프로젝트를 찾을 수 없어요.</S.EmptyText>
      </S.Center>
    );
  }

  const hasPatternPdf = !!pendingPdf || !!patternUrl;
  const patternPdfTitle = patternUrl
    ? patternPdfName || getPdfNameFromUrl(patternUrl)
    : '';

  // 길게 눌러 삭제할 때만 확인 (스와이프 휴지통은 그 자체가 명시적인 동작이라 바로 삭제)
  const confirmClear = (name: string, clear: () => void) => {
    Alert.alert(`${name} 삭제`, `${name}을(를) 삭제할까요?`, [
      {text: '취소', style: 'cancel'},
      {text: '삭제', style: 'destructive', onPress: clear},
    ]);
  };

  // 실/바늘 직접 입력 — 한 줄에 하나씩. 줄마다 탭은 그 자리에서 수정, 밀면 삭제.
  // 입력칸이 열린 줄은 같은 자리에 입력칸으로, 새 줄은 맨 아래에 입력칸으로 보여줌
  const toLines = (text: string) => (text ? text.split('\n') : []);

  const startDirectInput = (kind: 'yarn' | 'needle') => {
    const lines = toLines(kind === 'yarn' ? yarnInfo : needleInfo);
    (kind === 'yarn' ? setEditingYarnLine : setEditingNeedleLine)(lines.length);
  };

  const renderDirectInfo = (kind: 'yarn' | 'needle') => {
    const isYarn = kind === 'yarn';
    const field = isYarn ? 'yarnInfo' : 'needleInfo';
    const label = isYarn ? '실' : '바늘';
    const lines = toLines(isYarn ? yarnInfo : needleInfo);
    const editingLine = isYarn ? editingYarnLine : editingNeedleLine;
    const setEditingLine = isYarn ? setEditingYarnLine : setEditingNeedleLine;

    const writeLines = (next: string[]) => setField(field, next.join('\n'));
    const removeLine = (i: number) =>
      writeLines(lines.filter((_, j) => j !== i));

    const renderInput = (i: number) => (
      <S.InfoInlineInput
        key={`input-${i}`}
        autoFocus
        // 박스 안의 한 줄 그대로 입력칸이 됨 — 테두리 없이 흰 배경으로만 편집 중임을 표시
        placeholder={
          isYarn ? '어떤 실을 사용하셨나요?' : '어떤 바늘을 사용하셨나요?'
        }
        value={lines[i] ?? ''}
        // 줄바꿈이 곧 항목 구분이라 입력값 안의 줄바꿈은 공백으로
        onChangeText={v => {
          const next = [...lines];
          next[i] = v.replace(/\n/g, ' ');
          writeLines(next);
        }}
        placeholderTextColor="#ccc"
        multiline
        blurOnSubmit
        returnKeyType="done"
        // 입력을 마치면 빈 줄/앞뒤 공백 정리
        onBlur={() => {
          setEditingLine(null);
          writeLines(lines.map(l => l.trim()).filter(Boolean));
        }}
        maxLength={200}
      />
    );

    const nodes = lines.map((line, i) => {
      if (i === editingLine) return renderInput(i);
      if (!line.trim()) return null;
      return (
        <SwipeDeleteRow
          key={`line-${i}`}
          enabled={canEdit}
          onDelete={() => removeLine(i)}>
          <PressableRow
            disabled={!canEdit}
            onPress={() => setEditingLine(i)}
            onLongPress={() =>
              confirmClear(`직접 입력한 ${label}`, () => removeLine(i))
            }>
            <S.InfoValue style={{flex: 1}}>{line}</S.InfoValue>
          </PressableRow>
        </SwipeDeleteRow>
      );
    });
    // 새 줄 입력 중
    if (editingLine !== null && editingLine >= lines.length) {
      nodes.push(renderInput(editingLine));
    }
    return nodes;
  };

  return (
    <S.Container>
      {(isSubmitting || isCopying) && (
        <S.LoadingOverlay>
          <ActivityIndicator size="large" color="#ffffff" />
        </S.LoadingOverlay>
      )}
      {/* 게이지/실 사용량 바텀시트가 React 트리상 이 스크롤뷰 안에 있어서,
          기본값(never)이면 키보드가 열린 상태의 첫 터치를 스크롤뷰가 가져가 키보드만 닫힘 */}
      <KeyboardAvoid keyboardShouldPersistTaps="handled">
        {/* ══ SNS 스타일: 제목 + 설명 ══════════════════════ */}
        <S.PostArea>
          <S.TitleWithThumbnailRow>
            {(canEdit ||
              thumbnailUrl ||
              pendingThumbnail ||
              fallbackThumbnailUrl) && (
              <S.ThumbnailWrapper
                onPress={
                  canEdit ? () => setShowThumbnailSheet(true) : undefined
                }
                activeOpacity={canEdit ? 0.7 : 1}
                disabled={!canEdit}>
                {pendingThumbnail ? (
                  <S.ThumbnailImage source={{uri: pendingThumbnail}} />
                ) : thumbnailUrl ? (
                  <S.ThumbnailImage source={{uri: thumbnailUrl}} />
                ) : fallbackThumbnailUrl ? (
                  <S.ThumbnailImage source={{uri: fallbackThumbnailUrl}} />
                ) : (
                  <S.ThumbnailPlaceholder>
                    <Icon name="camera" size={20} color="#ccc" />
                  </S.ThumbnailPlaceholder>
                )}
                {canEdit &&
                  (thumbnailUrl ||
                    pendingThumbnail ||
                    fallbackThumbnailUrl) && (
                    <S.ThumbnailEditBadge>
                      <Icon name="camera" size={10} color="#fff" />
                    </S.ThumbnailEditBadge>
                  )}
              </S.ThumbnailWrapper>
            )}
            <View style={{flex: 1}}>
              {canEdit ? (
                <S.TitleInputFlex
                  placeholder="프로젝트 이름을 입력해주세요"
                  value={title}
                  onChangeText={v => setField('title', v)}
                  placeholderTextColor="#ccc"
                  multiline
                  maxLength={50}
                />
              ) : (
                <S.TitleFlex>{project!.title}</S.TitleFlex>
              )}
            </View>

            {isMyProject && (
              <S.ActionSheetTrigger onPress={() => setShowActionSheet(true)}>
                <Icon name="more-horizontal" size={20} color="#bbb" />
              </S.ActionSheetTrigger>
            )}
          </S.TitleWithThumbnailRow>

          <S.PostAreaDivider />

          {canEdit ? (
            <S.DescriptionInput
              placeholder={'어떤 작품인지 자유롭게 설명해주세요'}
              value={content}
              onChangeText={v => setField('content', v)}
              multiline
              textAlignVertical="top"
              placeholderTextColor="#bbb"
              maxLength={2000}
            />
          ) : project ? (
            <>
              {project.content ? <S.Body>{project.content}</S.Body> : null}
              <S.ProjectDate>
                <S.StatusDateGroup>
                  {getProjectDateLabel(
                    project.is_completed,
                    project.started_at,
                    project.completed_at,
                  ) && (
                    <S.DateChip activeOpacity={1} disabled>
                      <Icon name="calendar" size={12} color="#888" />
                      <S.DateChipText>
                        {getProjectDateLabel(
                          project.is_completed,
                          project.started_at,
                          project.completed_at,
                        )}
                      </S.DateChipText>
                    </S.DateChip>
                  )}
                </S.StatusDateGroup>
                <S.SaveBadge
                  onPress={handleToggleSave}
                  disabled={isSaveLoading}>
                  {isSaved ? (
                    <SavedCheckIcon width={12} height={12} color="#666666" />
                  ) : (
                    <SaveIcon width={16} height={16} color="#454545" />
                  )}
                  <S.SaveBadgeText>
                    {isSaved ? '뜨개함 보관 중' : '뜨개함 담기'}{' '}
                  </S.SaveBadgeText>
                </S.SaveBadge>
              </S.ProjectDate>
            </>
          ) : null}

          {/* {!isCreateMode && project && (
            <S.MetaRow>
              <S.Date>
                {new Date(project.created_at).toLocaleDateString('ko-KR')}
              </S.Date>
            </S.MetaRow>
          )} */}
        </S.PostArea>

        {/* ══ 뜨개 상태 – 세그먼트 컨트롤 + 날짜 (내 프로젝트) ══ */}
        {canEdit && (
          <S.MetaSection>
            <S.MetaRow style={{alignItems: 'flex-start', borderBottomWidth: 0}}>
              <S.MetaRowLeft>
                <S.MetaRowTitle style={{paddingTop: 6}}>
                  뜨개 상태
                </S.MetaRowTitle>
              </S.MetaRowLeft>
              <View style={{alignItems: 'flex-end', gap: 10}}>
                <S.StatusSegment>
                  <S.StatusSegmentButton
                    active={formStatus === 'planned'}
                    onPress={() => setField('formStatus', 'planned')}>
                    <S.StatusSegmentText active={formStatus === 'planned'}>
                      예정
                    </S.StatusSegmentText>
                  </S.StatusSegmentButton>
                  <S.StatusSegmentButton
                    active={formStatus === 'in_progress'}
                    onPress={() => setField('formStatus', 'in_progress')}>
                    <S.StatusSegmentText active={formStatus === 'in_progress'}>
                      진행 중
                    </S.StatusSegmentText>
                  </S.StatusSegmentButton>
                  <S.StatusSegmentButton
                    active={formStatus === 'completed'}
                    onPress={() => setField('formStatus', 'completed')}>
                    <S.StatusSegmentText active={formStatus === 'completed'}>
                      완료
                    </S.StatusSegmentText>
                  </S.StatusSegmentButton>
                </S.StatusSegment>
                {formStatus !== 'planned' && (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                    }}>
                    {formStatus === 'completed' ? (
                      <>
                        <S.DateChip onPress={() => openCalendar('started')}>
                          <Icon name="calendar" size={12} color="#888" />
                          <S.DateChipText>
                            {startedAt
                              ? formatDateDisplay(startedAt)
                              : todayDisplay}
                          </S.DateChipText>
                        </S.DateChip>
                        <S.DateRangeSep>~</S.DateRangeSep>
                        <S.DateChip onPress={() => openCalendar('completed')}>
                          <Icon name="calendar" size={12} color="#888" />
                          <S.DateChipText>
                            {formatDateDisplay(completedAt, '종료일')}
                          </S.DateChipText>
                        </S.DateChip>
                      </>
                    ) : (
                      <S.DateChip onPress={() => openCalendar('started')}>
                        <Icon name="calendar" size={12} color="#888" />
                        <S.DateChipText>
                          {startedAt
                            ? formatDateDisplay(startedAt)
                            : todayDisplay}
                        </S.DateChipText>
                      </S.DateChip>
                    )}
                  </View>
                )}
              </View>
            </S.MetaRow>
          </S.MetaSection>
        )}

        {/* ══ 정보 섹션: 실 · 바늘 · 도안 ══════════════════ */}
        {/* 다른 사람 프로젝트는 값이 있는 항목만, 전부 비어 있으면 섹션 자체를 숨김 */}
        {(canEdit || hasKnitInfo) && (
          <S.InfoSection>
            <S.InfoHeaderRow>
              <S.Label>뜨개 정보</S.Label>
            </S.InfoHeaderRow>
            {canEdit && (
              <S.InfoSectionHint>
                항목을 눌러 수정하고, 왼쪽으로 밀어 삭제할 수 있어요.
              </S.InfoSectionHint>
            )}
            {(canEdit || !!yarnInfo || linkedYarns.length > 0) && (
              <S.InfoRow>
                <S.InfoContent>
                  {DRAWER_TAB_ENABLED ? (
                    <ProjectDrawerLinks
                      kind="yarn"
                      label="실"
                      items={linkedYarns}
                      onChangeSelection={handleDrawerSelection('yarn')}
                      onChangeUsage={handleYarnUsage}
                      editable={canEdit}
                      isCreateMode={isCreateMode}
                      projectId={projectId}
                      directInput={renderDirectInfo('yarn')}
                      onDirectInput={() => startDirectInput('yarn')}
                      directEditing={isEditingYarnInfo}
                    />
                  ) : (
                    <>
                      <InfoLabelRow
                        label="실"
                        empty={!yarnInfo.trim() && !isEditingYarnInfo}
                        onPress={
                          canEdit && !isEditingYarnInfo
                            ? () => startDirectInput('yarn')
                            : undefined
                        }
                      />
                      <InfoGroup>{renderDirectInfo('yarn')}</InfoGroup>
                    </>
                  )}
                </S.InfoContent>
              </S.InfoRow>
            )}

            {(canEdit || !!needleInfo || linkedNeedles.length > 0) && (
              <S.InfoRow>
                <S.InfoContent>
                  {DRAWER_TAB_ENABLED ? (
                    <ProjectDrawerLinks
                      kind="needle"
                      label="바늘"
                      items={linkedNeedles}
                      onChangeSelection={handleDrawerSelection('needle')}
                      editable={canEdit}
                      isCreateMode={isCreateMode}
                      projectId={projectId}
                      directInput={renderDirectInfo('needle')}
                      onDirectInput={() => startDirectInput('needle')}
                      directEditing={isEditingNeedleInfo}
                    />
                  ) : (
                    <>
                      <InfoLabelRow
                        label="바늘"
                        empty={!needleInfo.trim() && !isEditingNeedleInfo}
                        onPress={
                          canEdit && !isEditingNeedleInfo
                            ? () => startDirectInput('needle')
                            : undefined
                        }
                      />
                      <InfoGroup>{renderDirectInfo('needle')}</InfoGroup>
                    </>
                  )}
                </S.InfoContent>
              </S.InfoRow>
            )}

            {DRAWER_TAB_ENABLED && (canEdit || gauges.length > 0) && (
              <S.InfoRow>
                <S.InfoContent>
                  <ProjectGauges
                    gauges={gauges}
                    editable={canEdit}
                    onSave={handleGaugeSave}
                    onDelete={handleGaugeDelete}
                  />
                </S.InfoContent>
              </S.InfoRow>
            )}

            {/* 도안: 텍스트(공개) + PDF 첨부(나만 보기)를 한 항목으로 */}
            {(canEdit || !!patternInfo) && (
              <S.InfoRow>
                <S.InfoContent>
                  {/* 텍스트·PDF 중 비어 있는 쪽만 시트에 나옴, 둘 다 있으면 화살표 숨김 */}
                  <InfoLabelRow
                    label="도안"
                    empty={
                      !patternInfo && !hasPatternPdf && !isEditingPatternInfo
                    }
                    // 도안 PDF 공개 범위 안내 (PDF는 작성자만 첨부/열람)
                    onInfo={canEdit ? () => setPdfInfoVisible(true) : undefined}
                    onPress={
                      canEdit &&
                      !isEditingPatternInfo &&
                      (!patternInfo || !hasPatternPdf)
                        ? () => setPatternAddMenuVisible(true)
                        : undefined
                    }
                  />
                  {isEditingPatternInfo && (
                    <S.InfoInputBordered
                      autoFocus
                      placeholder="어떤 도안을 참고하셨나요?"
                      value={patternInfo}
                      onChangeText={v => setField('patternInfo', v)}
                      placeholderTextColor="#ccc"
                      multiline
                      onBlur={() => setIsEditingPatternInfo(false)}
                      maxLength={1000}
                    />
                  )}
                  <InfoGroup>
                    {!isEditingPatternInfo && !!patternInfo && (
                      // 카드 탭은 수정, 안의 링크 탭은 링크 열기
                      <SwipeDeleteRow
                        enabled={canEdit}
                        onDelete={() => setField('patternInfo', '')}>
                        <PressableRow
                          disabled={!canEdit}
                          onPress={() => setIsEditingPatternInfo(true)}
                          onLongPress={() =>
                            confirmClear('도안', () =>
                              setField('patternInfo', ''),
                            )
                          }>
                          <View style={{flex: 1}}>
                            {renderTextWithLinks(patternInfo)}
                          </View>
                        </PressableRow>
                      </SwipeDeleteRow>
                    )}

                    {/* PDF는 작성자만 보임 */}
                    {canEdit && hasPatternPdf && (
                      // 카드 탭은 PDF 열기 (공개 범위 안내는 도안 라벨 옆 ⓘ),
                      // 밀거나 길게 누르면 삭제 (다시 올려야 해서 둘 다 확인 후 삭제)
                      <SwipeDeleteRow enabled onDelete={handleRemovePdf}>
                        <PressableRow
                          onLongPress={handleRemovePdf}
                          onPress={() =>
                            navigation.navigate(
                              PROJECTS_ROUTES.PDF_VIEWER,
                              pendingPdf
                                ? {
                                    pdfUrl: pendingPdf.uri,
                                    title: pendingPdf.name,
                                  }
                                : {pdfPath: patternUrl, title: patternPdfTitle},
                            )
                          }>
                          <Icon name="paperclip" size={13} color="#bbb" />
                          <S.InfoValue style={{flex: 1}} numberOfLines={1}>
                            {pendingPdf ? pendingPdf.name : patternPdfTitle}
                          </S.InfoValue>
                        </PressableRow>
                      </SwipeDeleteRow>
                    )}
                  </InfoGroup>
                </S.InfoContent>
              </S.InfoRow>
            )}
          </S.InfoSection>
        )}

        {/* ══ 공개 설정 (내 프로젝트) ══════════════════════ */}
        {/* 밖에는 상태만 (아이콘 + 두 줄 문장), 탭하면 바텀시트에서 토글 */}
        {canEdit && (
          <S.MetaSection>
            <S.VisibilityRow
              activeOpacity={0.7}
              onPress={() => setVisibilitySheetVisible(true)}>
              <S.VisibilityIcon>
                <Icon
                  name={formVisibility === 'public' ? 'globe' : 'lock'}
                  size={18}
                  color="#999"
                />
              </S.VisibilityIcon>
              <S.MetaRowLeft>
                <S.MetaRowTitle>
                  {formVisibility === 'public' ? '전체 공개 중' : '나만 보기'}
                </S.MetaRowTitle>
                <S.MetaRowSub>{visibilitySub}</S.MetaRowSub>
              </S.MetaRowLeft>
              <Icon name="chevron-right" size={18} color="#bbb" />
            </S.VisibilityRow>
          </S.MetaSection>
        )}

        {/* ══ 뜨개 로그 ════════════════════════════════════ */}
        {/* 다른 사람 프로젝트는 로그가 있을 때만 */}
        {(canEdit || pendingLogs.length > 0) && (
          <S.Section>
            <S.PostHeaderRow>
              <S.Label>
                뜨개 로그({isCreateMode ? 0 : pendingLogs.length})
              </S.Label>
              {canEdit && !isCreateMode && pendingLogs.length > 0 && (
                <S.AddButton
                  onPress={() =>
                    formStatus === 'planned'
                      ? showPlannedStatusToast()
                      : addPendingLog()
                  }
                  disabled={hasTodayLog && formStatus !== 'planned'}
                  style={{
                    opacity: hasTodayLog || formStatus === 'planned' ? 0.4 : 1,
                  }}>
                  <Icon name="plus" size={16} color="#fff" />
                  <S.AddButtonText>로그 추가</S.AddButtonText>
                </S.AddButton>
              )}
            </S.PostHeaderRow>

            {isCreateMode ? (
              <S.EmptyPosts>
                <S.EmptyText>프로젝트 저장 후 추가할 수 있어요</S.EmptyText>
              </S.EmptyPosts>
            ) : pendingLogs.length === 0 ? (
              <S.EmptyPosts>
                <S.EmptyText>
                  {formStatus === 'planned'
                    ? '예정 상태에서는 기록을 추가할 수 없어요'
                    : '아직 기록이 없어요'}
                </S.EmptyText>
                {canEdit && formStatus !== 'planned' && (
                  <S.EmptyAddButton onPress={addPendingLog}>
                    <S.EmptyAddButtonText>
                      첫 로그 추가하기
                    </S.EmptyAddButtonText>
                  </S.EmptyAddButton>
                )}
              </S.EmptyPosts>
            ) : (
              <>
                {pendingLogs.slice(0, MAX_LENGTH_LOG).map((log, index) => {
                  const isLast =
                    index ===
                      Math.min(pendingLogs.length, MAX_LENGTH_LOG) - 1 &&
                    pendingLogs.length <= MAX_LENGTH_LOG;
                  return (
                    <S.LogTimelineRow key={log.key}>
                      <S.LogTimelineDotCol>
                        <S.LogTimelineDot active={log.isEditable} />
                        {!isLast && <S.LogTimelineLine />}
                      </S.LogTimelineDotCol>
                      <S.LogTimelineContent>
                        <S.LogTimelineDateRow>
                          <S.LogTimelineDate active={log.isEditable}>
                            {log.isEditable
                              ? `오늘 · ${new Date().toLocaleDateString(
                                  'ko-KR',
                                  {
                                    month: 'long',
                                    day: 'numeric',
                                  },
                                )}`
                              : new Date(log.created_at!).toLocaleDateString(
                                  'ko-KR',
                                  {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                  },
                                )}
                          </S.LogTimelineDate>
                          {canEdit && log.isEditable && (
                            <TouchableOpacity
                              onPress={() => removePendingLog(log)}>
                              <Icon name="x" size={14} color="#bbb" />
                            </TouchableOpacity>
                          )}
                        </S.LogTimelineDateRow>
                        {log.isEditable && isMyProject ? (
                          <S.LogInputWrapper
                            isFocused={focusedLogId === log.key}>
                            <S.LogInput
                              placeholder="오늘 뜬 내용을 기록해보세요"
                              value={log.content}
                              onChangeText={text =>
                                updatePendingLog(log.id, text)
                              }
                              onFocus={() => setFocusedLogId(log.key)}
                              onBlur={() => setFocusedLogId(null)}
                              placeholderTextColor="#ccc"
                              multiline
                              maxLength={500}
                            />
                          </S.LogInputWrapper>
                        ) : (
                          <S.LogContent>{log.content}</S.LogContent>
                        )}
                      </S.LogTimelineContent>
                    </S.LogTimelineRow>
                  );
                })}
                {pendingLogs.length > MAX_LENGTH_LOG && (
                  <S.ViewAllButton
                    onPress={() => {
                      navigation.navigate(PROJECTS_ROUTES.PROJECT_LOGS_ALL, {
                        projectId: projectId!,
                        projectTitle: project?.title,
                      });
                    }}>
                    <S.ViewAllButtonText>
                      전체 보기 ({pendingLogs.length}개)
                    </S.ViewAllButtonText>
                  </S.ViewAllButton>
                )}
              </>
            )}
          </S.Section>
        )}

        {/* ══ 게시물 ════════════════════════════════════ */}
        <S.Section style={{borderBottomWidth: 0}}>
          <S.PostHeaderRow>
            <S.Label>게시물 ({posts.length})</S.Label>
            {isMyProject && posts.length > 0 && (
              <S.AddButton
                onPress={() =>
                  formStatus === 'planned'
                    ? showPlannedStatusToast()
                    : handleAddPostPress()
                }
                style={{opacity: formStatus === 'planned' ? 0.4 : 1}}>
                <Icon name="plus" size={16} color="#fff" />
                <S.AddButtonText>게시물 추가</S.AddButtonText>
              </S.AddButton>
            )}
          </S.PostHeaderRow>

          {isCreateMode ? (
            <S.EmptyPosts>
              <S.EmptyText>프로젝트 저장 후 추가할 수 있어요</S.EmptyText>
            </S.EmptyPosts>
          ) : posts.length === 0 ? (
            <S.EmptyPosts>
              <S.EmptyText>
                {formStatus === 'planned'
                  ? '예정 상태에서는 게시물을 추가할 수 없어요'
                  : '아직 게시물이 없어요'}
              </S.EmptyText>
              {isMyProject && formStatus !== 'planned' && (
                <S.EmptyAddButton onPress={handleAddPostPress}>
                  <S.EmptyAddButtonText>
                    첫 게시물 추가하기
                  </S.EmptyAddButtonText>
                </S.EmptyAddButton>
              )}
            </S.EmptyPosts>
          ) : (
            <>
              <View style={{gap: 16}}>
                {posts.slice(0, MAX_LENGTH_POST).map(post => (
                  <S.PostCard key={post.id}>
                    {post.post_images.length > 0 && (
                      <PostImageCarousel
                        images={post.post_images
                          .slice()
                          .sort((a, b) => a.display_order - b.display_order)}
                      />
                    )}
                    <TouchableOpacity
                      onPress={() =>
                        navigation.navigate(POST_ROUTES.POST_DETAIL, {
                          postId: post.id,
                        })
                      }
                      activeOpacity={0.5}>
                      <S.PostDateRow>
                        <Icon name="calendar" size={12} color="#191919" />
                        <S.PostDateText>
                          {new Date(post.created_at).toLocaleDateString(
                            'ko-KR',
                            {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            },
                          )}
                        </S.PostDateText>
                        {post.likes_count !== undefined && (
                          <S.PostStatsRow>
                            {project?.likes_enabled && (
                              <S.PostStatItem>
                                {post.is_liked ? (
                                  <LikedIcon width={12} height={12} />
                                ) : (
                                  <LikeIcon width={13} height={13} />
                                )}
                                {(post.likes_count ?? 0) > 0 && (
                                  <S.PostStatText>
                                    {post.likes_count}
                                  </S.PostStatText>
                                )}
                              </S.PostStatItem>
                            )}
                            {project?.comments_enabled && (
                              <S.PostStatItem>
                                <CommentIcon width={13} height={13} />
                                {(post.comments_count ?? 0) > 0 && (
                                  <S.PostStatText>
                                    {post.comments_count}
                                  </S.PostStatText>
                                )}
                              </S.PostStatItem>
                            )}
                          </S.PostStatsRow>
                        )}
                      </S.PostDateRow>
                      <PostContentPreview content={post.content ?? ''} />
                    </TouchableOpacity>
                  </S.PostCard>
                ))}
              </View>
              {posts.length > MAX_LENGTH_POST && (
                <S.ViewAllButton
                  onPress={() => {
                    navigation.navigate(PROJECTS_ROUTES.PROJECT_POSTS_ALL, {
                      projectId: projectId!,
                      projectTitle: project?.title,
                    });
                  }}>
                  <S.ViewAllButtonText>
                    전체 보기 ({posts.length}개)
                  </S.ViewAllButtonText>
                </S.ViewAllButton>
              )}
            </>
          )}
        </S.Section>

        <View style={{height: 40}} />
      </KeyboardAvoid>

      {/* 뜨개함 저장 토스트 */}
      {showSaveToast && (
        <S.SaveToast onPress={handleGoToSavedProjects} activeOpacity={0.85}>
          <S.SaveToastText>내 뜨개함에 담았어요.</S.SaveToastText>
          <S.SaveToastAction>바로가기</S.SaveToastAction>
        </S.SaveToast>
      )}

      {/* 예정 상태 추가 불가 토스트 */}
      {showPlannedToast && (
        <S.SaveToast activeOpacity={1}>
          <S.SaveToastText>
            예정 상태인 프로젝트는 추가할 수 없어요.
          </S.SaveToastText>
        </S.SaveToast>
      )}

      {!isCreateMode && (
        <ActionSheetModal
          visible={showActionSheet}
          onClose={() => setShowActionSheet(false)}
          actions={[
            {
              label: isCopying ? '복사 중...' : '복사하기',
              onPress: handleCopyProject,
            },
            {
              label: isDeleting ? '삭제 중...' : '삭제하기',
              onPress: handleDeleteProject,
              isDestructive: true,
            },
          ]}
        />
      )}

      {/* 공개 설정 바텀시트 — 토글을 바꾸면 폼 상태에 바로 반영 */}
      {canEdit && (
        <ActionSheetModal
          visible={visibilitySheetVisible}
          onClose={() => setVisibilitySheetVisible(false)}
          showCancel={false}>
          <View style={{paddingHorizontal: 20, paddingBottom: 8}}>
            <S.SheetTitle>공개 설정</S.SheetTitle>
                <S.MetaRow
                  style={formVisibility === 'private' ? {borderBottomWidth: 0} : undefined}>
                  <S.MetaRowLeft>
                    <S.MetaRowTitle>게시물 공개</S.MetaRowTitle>
                    <S.MetaRowSub>이 프로젝트의 게시물 공개 여부</S.MetaRowSub>
                  </S.MetaRowLeft>
                  <Switch
                    value={formVisibility === 'public'}
                    onValueChange={v => {
                      setField('formVisibility', v ? 'public' : 'private');
                      // 비공개로 전환하면 좋아요/댓글은 어차피 DB에서도 전부 막히니
                      // 토글도 같이 꺼서 실제 상태와 안 어긋나게 맞춤
                      if (!v) {
                        setField('formLikesEnabled', false);
                        setField('formCommentsEnabled', false);
                      }
                    }}
                    style={{transform: [{scaleX: 0.8}, {scaleY: 0.8}]}}
                  />
                </S.MetaRow>

                {formVisibility === 'public' && (
                  <>
                    {/* 좋아요 on/off */}
                    <S.MetaRow>
                      <S.MetaRowLeft>
                        <S.MetaRowTitle>좋아요</S.MetaRowTitle>
                        <S.MetaRowSub>이 프로젝트의 게시물에 좋아요 허용</S.MetaRowSub>
                      </S.MetaRowLeft>
                      <Switch
                        value={formLikesEnabled}
                        onValueChange={v => setField('formLikesEnabled', v)}
                        style={{transform: [{scaleX: 0.8}, {scaleY: 0.8}]}}
                      />
                    </S.MetaRow>

                    {/* 댓글 on/off */}
                    <S.MetaRow style={{borderBottomWidth: 0}}>
                      <S.MetaRowLeft>
                        <S.MetaRowTitle>댓글</S.MetaRowTitle>
                        <S.MetaRowSub>이 프로젝트의 게시물에 댓글 허용</S.MetaRowSub>
                      </S.MetaRowLeft>
                      <Switch
                        value={formCommentsEnabled}
                        onValueChange={v => setField('formCommentsEnabled', v)}
                        style={{transform: [{scaleX: 0.8}, {scaleY: 0.8}]}}
                      />
                    </S.MetaRow>
                  </>
                )}
          </View>
        </ActionSheetModal>
      )}

      <ActionSheetModal
        visible={patternAddMenuVisible}
        onClose={() => setPatternAddMenuVisible(false)}
        actions={[
          ...(!patternInfo
            ? [
                {
                  label: '직접 입력하기',
                  onPress: () => setIsEditingPatternInfo(true),
                },
              ]
            : []),
          ...(!hasPatternPdf
            ? [{label: 'PDF 첨부하기', onPress: handlePickPdf}]
            : []),
        ]}
      />

      <ActionSheetModal
        visible={pdfInfoVisible}
        onClose={() => setPdfInfoVisible(false)}
        showCancel={false}>
        <View style={{padding: 20, gap: 8}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
            <Icon name="lock" size={16} color="#555" />
            <S.InfoLabel style={{fontSize: 15}}>
              도안 PDF는 나만 볼 수 있어요
            </S.InfoLabel>
          </View>
          <S.InfoValue style={{color: '#999', lineHeight: 20}}>
            {
              '업로드한 도안 PDF는 나에게만 표시돼요.\n다른 사람의 프로젝트에서는 이 항목이 보이지 않아요.'
            }
          </S.InfoValue>
        </View>
      </ActionSheetModal>

      {/* 캘린더 모달 */}
      <CalendarModal
        visible={showCalendar}
        mode={formStatus === 'completed' ? 'range' : 'single'}
        initialDate={formStatus !== 'completed' ? startedAt : undefined}
        initialStart={formStatus === 'completed' ? startedAt : undefined}
        initialEnd={formStatus === 'completed' ? completedAt : undefined}
        maxDate={(() => {
          const today = new Date();
          return `${today.getFullYear()}-${String(
            today.getMonth() + 1,
          ).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        })()}
        onConfirm={handleCalendarConfirm}
        onClose={() => setShowCalendar(false)}
      />

      {/* 대표이미지 선택 바텀시트 */}
      <ActionSheetModal
        visible={showThumbnailSheet}
        onClose={() => setShowThumbnailSheet(false)}
        actions={[
          {label: '갤러리에서 선택', onPress: handlePickThumbnailFromGallery},
          {label: '카메라로 촬영', onPress: handlePickThumbnailFromCamera},
          {
            label: '게시물에서 선택',
            onPress: () => {
              setShowThumbnailSheet(false);
              setTimeout(() => setShowPostImagePicker(true), 300);
            },
            disabled: allPostImages.length === 0,
          },
          {
            label: '대표 이미지 초기화',
            onPress: handleRemoveThumbnail,
            isDestructive: true,
            disabled:
              !thumbnailUrl && !pendingThumbnail && !fallbackThumbnailUrl,
          },
        ]}>
        <View style={{paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4}}>
          <S.InfoLabel style={{fontSize: 13, color: '#999'}}>
            초기 이미지는 첫번째 게시물입니다.
          </S.InfoLabel>
          <S.InfoLabel style={{fontSize: 13, color: '#999'}}>
            언제든 등록/수정할 수 있어요.
          </S.InfoLabel>
        </View>
      </ActionSheetModal>

      {/* 게시물 이미지 선택 모달 */}
      <Modal
        visible={showPostImagePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPostImagePicker(false)}>
        <S.PostImagePickerOverlay>
          <S.PostImagePickerSheet>
            <S.PostImagePickerHeader>
              <S.PostImagePickerTitle>게시물에서 선택</S.PostImagePickerTitle>
              <TouchableOpacity onPress={() => setShowPostImagePicker(false)}>
                <Icon name="x" size={20} color="#555" />
              </TouchableOpacity>
            </S.PostImagePickerHeader>
            <ScrollView>
              <S.PostImageGrid>
                {postImageRows.map((row, rowIdx) => (
                  <View
                    key={rowIdx}
                    style={{
                      flexDirection: 'row',
                      gap: POST_IMAGE_GRID_GAP,
                      justifyContent:
                        row.length === 3 ? 'center' : 'flex-start',
                    }}>
                    {row.map((uri, idx) => (
                      <S.PostImageThumb
                        key={idx}
                        style={{width: POST_IMAGE_THUMB_SIZE}}
                        onPress={() => handlePickThumbnailFromPost(uri)}>
                        <FastImage
                          source={{uri}}
                          style={{width: '100%', height: '100%'}}
                          resizeMode={FastImage.resizeMode.cover}
                        />
                      </S.PostImageThumb>
                    ))}
                  </View>
                ))}
              </S.PostImageGrid>
            </ScrollView>
          </S.PostImagePickerSheet>
        </S.PostImagePickerOverlay>
      </Modal>
    </S.Container>
  );
}
