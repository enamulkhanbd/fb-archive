import { useEffect, useRef, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Image as ImageIcon, X, Upload, Film } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars, shadowVars } from '@astryxdesign/core/theme/tokens.stylex';
import type { ArchivePost, MediaItem } from '../types/archive';
import { useAuth } from '../context/AuthContext';
import { createUserPost, updateUserPost, uploadUserMedia } from '../hooks/useUserPosts';
import { useToast } from './ui/Toast';
import Avatar from './Avatar';

interface PendingMediaItem {
  localId: string;
  previewUrl: string;
  type: 'photo' | 'video';
  file?: File;
  uploaded?: MediaItem;
  progress: number;
  uploading: boolean;
  error?: string;
}

const styles = stylex.create({
  composerCard: {
    marginBottom: {
      default: '0px',
      '@media (min-width: 768px)': '16px',
    },
    borderRadius: {
      default: '0px',
      '@media (min-width: 768px)': radiusVars['--radius-page'],
    },
    boxShadow: {
      default: 'none',
      '@media (min-width: 768px)': shadowVars['--shadow-low'],
    },
    borderBottomWidth: {
      default: '6px',
      '@media (min-width: 768px)': '0px',
    },
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-background-body'],
    padding: '10px 14px',
  },
  topRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  promptBtn: {
    flex: 1,
    minWidth: 0,
    textAlign: 'left',
    borderWidth: 0,
    borderRadius: radiusVars['--radius-full'],
    paddingBlock: {
      default: '8px',
      '@media (min-width: 768px)': '10px',
    },
    paddingInline: {
      default: '8px',
      '@media (min-width: 768px)': '16px',
    },
    backgroundColor: {
      default: 'transparent',
      '@media (min-width: 768px)': colorVars['--color-background-muted'],
    },
    color: colorVars['--color-text-secondary'],
    fontSize: '15px',
    fontFamily: 'inherit',
    cursor: 'pointer',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    filter: {
      default: 'none',
      ':hover': 'brightness(0.96)',
    },
  },
  inlinePhotoBtn: {
    display: {
      default: 'flex',
      '@media (min-width: 768px)': 'none',
    },
    width: '36px',
    height: '36px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    flexShrink: 0,
  },
  desktopActionsWrap: {
    display: {
      default: 'none',
      '@media (min-width: 768px)': 'block',
    },
  },
  divider: {
    height: '1px',
    backgroundColor: colorVars['--color-border'],
    marginBlock: '10px',
  },
  actionsRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionBtn: {
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    borderWidth: 0,
    borderRadius: radiusVars['--radius-element'],
    paddingBlock: '8px',
    paddingInline: '12px',
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-background-muted'],
    },
    color: colorVars['--color-text-secondary'],
    fontSize: '14px',
    fontWeight: 600,
    fontFamily: 'inherit',
    cursor: 'pointer',
  },
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 1100,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    display: 'flex',
    alignItems: {
      default: 'stretch',
      '@media (min-width: 768px)': 'center',
    },
    justifyContent: 'center',
    padding: {
      default: 0,
      '@media (min-width: 768px)': '16px',
    },
  },
  modal: {
    width: '100%',
    maxWidth: {
      default: '100%',
      '@media (min-width: 768px)': '520px',
    },
    height: {
      default: '100dvh',
      '@media (min-width: 768px)': 'auto',
    },
    maxHeight: {
      default: '100dvh',
      '@media (min-width: 768px)': '90vh',
    },
    display: 'flex',
    flexDirection: 'column',
    borderRadius: {
      default: 0,
      '@media (min-width: 768px)': radiusVars['--radius-page'],
    },
    backgroundColor: colorVars['--color-background-surface'],
    boxShadow: shadowVars['--shadow-high'],
    paddingTop: {
      default: 'env(safe-area-inset-top)',
      '@media (min-width: 768px)': 0,
    },
    paddingBottom: {
      default: 'env(safe-area-inset-bottom)',
      '@media (min-width: 768px)': 0,
    },
    overflow: 'hidden',
  },
  modalHeader: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBlock: '12px',
    paddingInline: '12px',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  closeBtn: {
    width: '34px',
    height: '34px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    filter: {
      default: 'none',
      ':hover': 'brightness(0.95)',
    },
  },
  modalBody: {
    flex: 1,
    padding: '16px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  authorRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  textarea: {
    width: '100%',
    minHeight: '110px',
    resize: 'none',
    borderWidth: 0,
    outline: 'none',
    backgroundColor: 'transparent',
    color: colorVars['--color-text-primary'],
    fontSize: '18px',
    lineHeight: 1.4,
    fontFamily: 'inherit',
    padding: 0,
  },
  dropZone: {
    borderWidth: '1px',
    borderStyle: 'dashed',
    borderColor: colorVars['--color-border'],
    borderRadius: radiusVars['--radius-element'],
    padding: '10px',
    transition: 'border-color 0.15s ease, background-color 0.15s ease',
  },
  dropZoneActive: {
    borderColor: colorVars['--color-accent'],
    backgroundColor: colorVars['--color-accent-muted'],
  },
  mediaGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
    gap: '8px',
  },
  mediaTile: {
    position: 'relative',
    aspectRatio: '1 / 1',
    borderRadius: radiusVars['--radius-element'],
    overflow: 'hidden',
    backgroundColor: colorVars['--color-background-muted'],
  },
  mediaEl: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },
  videoBadge: {
    position: 'absolute',
    left: '6px',
    bottom: '6px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    color: '#ffffff',
    paddingBlock: '3px',
    paddingInline: '6px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '11px',
    fontWeight: 600,
  },
  removeTileBtn: {
    position: 'absolute',
    top: '6px',
    right: '6px',
    width: '26px',
    height: '26px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  progressOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    paddingInline: '10px',
  },
  progressText: {
    color: '#ffffff',
    fontSize: '12px',
    fontWeight: 600,
  },
  progressTrack: {
    width: '100%',
    height: '6px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#ffffff',
    transition: 'width 0.15s ease',
  },
  emptyDropHint: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    paddingBlock: '18px',
    color: colorVars['--color-text-secondary'],
    cursor: 'pointer',
  },
  addBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBlock: '10px',
    paddingInline: '14px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colorVars['--color-border'],
    borderRadius: radiusVars['--radius-element'],
  },
  addIconBtn: {
    width: '36px',
    height: '36px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-background-muted'],
    },
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  errorBox: {
    paddingBlock: '8px',
    paddingInline: '12px',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: colorVars['--color-background-muted'],
    color: '#dc2626',
    fontSize: '13px',
  },
  modalFooter: {
    padding: '12px 16px 16px',
    display: 'flex',
    flexDirection: 'column',
  },
  hiddenInput: {
    display: 'none',
  },
});

function detectMediaType(file: File): 'photo' | 'video' | null {
  if (file.type.startsWith('image/')) return 'photo';
  if (file.type.startsWith('video/')) return 'video';
  if (/\.(jpe?g|png|gif|webp|avif|heic|heif)$/i.test(file.name)) return 'photo';
  if (/\.(mp4|mov|webm|m4v|3gp)$/i.test(file.name)) return 'video';
  return null;
}

interface PostComposerModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingPost?: ArchivePost | null;
  autoPickMedia?: boolean;
}

export function PostComposerModal({
  isOpen,
  onClose,
  editingPost = null,
  autoPickMedia = false,
}: PostComposerModalProps) {
  const { manifest } = useAuth();
  const { showToast } = useToast();
  const [text, setText] = useState('');
  const [items, setItems] = useState<PendingMediaItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const createdObjectUrlsRef = useRef<string[]>([]);

  const authorName = manifest?.profile.name || 'Enamul Khan';
  const authorAvatar = manifest?.profile.avatar || '';
  const firstName = authorName.split(' ')[0] || authorName;

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setSubmitting(false);
    setIsDragging(false);

    if (editingPost) {
      setText(editingPost.text || '');
      setItems(
        (editingPost.media || []).map((m, idx) => ({
          localId: `existing-${idx}-${m.uri}`,
          previewUrl: m.uri,
          type: m.type,
          uploaded: m,
          progress: 100,
          uploading: false,
        }))
      );
    } else {
      setText('');
      setItems([]);
      if (autoPickMedia) {
        setTimeout(() => fileInputRef.current?.click(), 80);
      }
    }
    setTimeout(() => textareaRef.current?.focus(), 60);
  }, [isOpen, editingPost, autoPickMedia]);

  useEffect(() => {
    return () => {
      for (const url of createdObjectUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
      createdObjectUrlsRef.current = [];
    };
  }, []);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(110, Math.min(el.scrollHeight, 320))}px`;
  }, [text, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const addFiles = (fileList: FileList | File[]) => {
    const next: PendingMediaItem[] = [];
    let skipped = 0;

    for (const file of Array.from(fileList)) {
      const type = detectMediaType(file);
      if (!type) {
        skipped++;
        continue;
      }
      if (file.size > 95 * 1024 * 1024) {
        setError(`"${file.name}" exceeds the 95 MB upload limit.`);
        continue;
      }
      const previewUrl = URL.createObjectURL(file);
      createdObjectUrlsRef.current.push(previewUrl);
      next.push({
        localId: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        previewUrl,
        type,
        file,
        progress: 0,
        uploading: false,
      });
    }

    if (skipped > 0) {
      setError('Only photo and video files are supported.');
    } else if (next.length > 0) {
      setError(null);
    }

    if (next.length > 0) {
      setItems(prev => [...prev, ...next]);
    }
  };

  const removeItem = (localId: string) => {
    setItems(prev => prev.filter(item => item.localId !== localId));
  };

  const canSubmit = !submitting && (text.trim().length > 0 || items.length > 0);

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);

    try {
      const uploadedMedia: MediaItem[] = [];

      for (const item of items) {
        if (item.uploaded) {
          uploadedMedia.push(item.uploaded);
          continue;
        }
        if (!item.file) continue;

        setItems(prev =>
          prev.map(x =>
            x.localId === item.localId ? { ...x, uploading: true, progress: 0, error: undefined } : x
          )
        );

        try {
          const saved = await uploadUserMedia(item.file, pct => {
            setItems(prev =>
              prev.map(x => (x.localId === item.localId ? { ...x, progress: pct } : x))
            );
          });
          uploadedMedia.push(saved);
          setItems(prev =>
            prev.map(x =>
              x.localId === item.localId
                ? { ...x, uploading: false, progress: 100, uploaded: saved }
                : x
            )
          );
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Upload failed';
          setItems(prev =>
            prev.map(x =>
              x.localId === item.localId ? { ...x, uploading: false, error: msg } : x
            )
          );
          throw new Error(`Failed to upload "${item.file.name}": ${msg}`);
        }
      }

      if (editingPost) {
        await updateUserPost(editingPost.id, { text: text.trim(), media: uploadedMedia });
        showToast('Post updated.');
      } else {
        await createUserPost({ text: text.trim(), media: uploadedMedia });
        showToast('Post published.');
      }

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save post.');
      setSubmitting(false);
    }
  };

  return (
    <div
      {...stylex.props(styles.backdrop)}
      onClick={e => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={editingPost ? 'Edit post' : 'Create post'}
    >
      <div {...stylex.props(styles.modal)}>
        <div {...stylex.props(styles.modalHeader)}>
          <button
            type="button"
            aria-label="Close"
            disabled={submitting}
            onClick={onClose}
            {...stylex.props(styles.closeBtn)}
          >
            <X size={18} />
          </button>
          <Text size="lg" weight="bold" color="primary">
            {editingPost ? 'Edit post' : 'Create post'}
          </Text>
          <Button
            label={
              submitting
                ? editingPost
                  ? 'Saving...'
                  : 'Posting...'
                : editingPost
                ? 'Save'
                : 'Post'
            }
            size="sm"
            variant="primary"
            isDisabled={!canSubmit}
            onClick={handleSubmit}
          />
        </div>

        <div {...stylex.props(styles.modalBody)}>
          <div {...stylex.props(styles.authorRow)}>
            <Avatar src={authorAvatar} name={authorName} size="md" />
            <Text size="sm" weight="semibold" color="primary">
              {authorName}
            </Text>
          </div>

          <textarea
            ref={textareaRef}
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={`What's on your mind, ${firstName}?`}
            disabled={submitting}
            {...stylex.props(styles.textarea)}
          />

          <div
            {...stylex.props(styles.dropZone, isDragging && styles.dropZoneActive)}
            onDragOver={e => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={e => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files?.length) {
                addFiles(e.dataTransfer.files);
              }
            }}
          >
            {items.length > 0 ? (
              <div {...stylex.props(styles.mediaGrid)}>
                {items.map(item => (
                  <div key={item.localId} {...stylex.props(styles.mediaTile)}>
                    {item.type === 'video' ? (
                      <>
                        <video
                          src={item.previewUrl}
                          muted
                          playsInline
                          {...stylex.props(styles.mediaEl)}
                        />
                        <span {...stylex.props(styles.videoBadge)}>
                          <Film size={11} />
                          Video
                        </span>
                      </>
                    ) : (
                      <img src={item.previewUrl} alt="" {...stylex.props(styles.mediaEl)} />
                    )}

                    {item.uploading && (
                      <div {...stylex.props(styles.progressOverlay)}>
                        <span {...stylex.props(styles.progressText)}>
                          {item.progress}%
                        </span>
                        <div {...stylex.props(styles.progressTrack)}>
                          <div
                            {...stylex.props(styles.progressBar)}
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {!submitting && (
                      <button
                        type="button"
                        aria-label="Remove attachment"
                        onClick={() => removeItem(item.localId)}
                        {...stylex.props(styles.removeTileBtn)}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={submitting}
                {...stylex.props(styles.emptyDropHint)}
                style={{ width: '100%', border: 'none', background: 'transparent' }}
              >
                <Upload size={20} />
                <Text size="sm" weight="semibold" color="primary">
                  Add photos or videos
                </Text>
                <Text size="xsm" color="secondary">
                  or drag and drop
                </Text>
              </button>
            )}
          </div>

          <div {...stylex.props(styles.addBar)}>
            <Text size="sm" weight="semibold" color="primary">
              Add to your post
            </Text>
            <button
              type="button"
              aria-label="Add photos or videos"
              title="Photo/video"
              disabled={submitting}
              onClick={() => fileInputRef.current?.click()}
              {...stylex.props(styles.addIconBtn)}
            >
              <ImageIcon size={22} color="#16a34a" />
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            onChange={e => {
              if (e.target.files?.length) addFiles(e.target.files);
              e.target.value = '';
            }}
            {...stylex.props(styles.hiddenInput)}
          />

          {error && <div {...stylex.props(styles.errorBox)}>{error}</div>}
        </div>

        <div {...stylex.props(styles.modalFooter)}>
          <Button
            label={
              submitting
                ? editingPost
                  ? 'Saving...'
                  : 'Posting...'
                : editingPost
                ? 'Save changes'
                : 'Post'
            }
            variant="primary"
            isDisabled={!canSubmit}
            onClick={handleSubmit}
          />
        </div>
      </div>
    </div>
  );
}

export default function PostComposer() {
  const { manifest } = useAuth();
  const [open, setOpen] = useState(false);
  const [autoPickMedia, setAutoPickMedia] = useState(false);

  const authorName = manifest?.profile.name || 'Enamul Khan';
  const authorAvatar = manifest?.profile.avatar || '';

  const openText = () => {
    setAutoPickMedia(false);
    setOpen(true);
  };

  const openMedia = () => {
    setAutoPickMedia(true);
    setOpen(true);
  };

  return (
    <>
      <Card padding={0} elevation="low" xstyle={styles.composerCard}>
        <div {...stylex.props(styles.topRow)}>
          <Avatar src={authorAvatar} name={authorName} size="md" />
          <button type="button" onClick={openText} {...stylex.props(styles.promptBtn)}>
            {`What's on your mind?`}
          </button>
          <button
            type="button"
            aria-label="Add photo or video"
            onClick={openMedia}
            {...stylex.props(styles.inlinePhotoBtn)}
          >
            <ImageIcon size={22} color="#16a34a" />
          </button>
        </div>

        <div {...stylex.props(styles.desktopActionsWrap)}>
          <div {...stylex.props(styles.divider)} />

          <div {...stylex.props(styles.actionsRow)}>
            <button type="button" onClick={openMedia} {...stylex.props(styles.quickActionBtn)}>
              <ImageIcon size={20} color="#16a34a" />
              <span>Photo/video</span>
            </button>
          </div>
        </div>
      </Card>

      <PostComposerModal
        isOpen={open}
        onClose={() => setOpen(false)}
        autoPickMedia={autoPickMedia}
      />
    </>
  );
}
