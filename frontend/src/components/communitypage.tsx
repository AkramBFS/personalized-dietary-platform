"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  LogIn,
  MessageSquare,
  Send,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  CommunityComment,
  CommunityPost,
  deleteCommunityPost,
  getCommunityPosts,
  postComment,
  resolveApiUrl,
} from "@/lib/api";
import { postCreateCommunityPost } from "@/lib/client/service";
import { CurrentProfileIdentity, getProfileIdentity } from "@/lib/profile";
import { buildLoginRedirectUrl } from "@/lib/auth";
import { formatDate } from "@/lib/formatters";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { FileUploadDropzone } from "@/components/ui/FileUploadDropzone";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { BRAND_NAME } from "@/lib/brand";

interface UserStats {
  username: string;
  postCount: number;
  commentCount: number;
  lastActive: string | null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function AvatarBadge({
  name,
  src,
  size = "md",
}: {
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "lg"
      ? "h-16 w-16 text-lg"
      : size === "sm"
        ? "h-7 w-7 text-[11px]"
        : "h-9 w-9 text-xs";

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${dims} shrink-0 rounded-full border border-border object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${dims} inline-flex shrink-0 items-center justify-center rounded-full border border-border bg-accent font-semibold text-brand`}
    >
      {getInitials(name)}
    </span>
  );
}

function UserChip({
  username,
  onClick,
}: {
  username: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <AvatarBadge name={username} size="md" />
      <span className="text-sm font-semibold text-foreground transition-colors group-hover:text-brand">
        {username}
      </span>
    </button>
  );
}

export default function CommunityComponent() {
  const [allPosts, setAllPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] =
    useState<CurrentProfileIdentity | null>(null);
  const [sortBy, setSortBy] = useState<"recent" | "oldest">("recent");

  // New post
  const [newPostText, setNewPostText] = useState("");
  const [newPostImage, setNewPostImage] = useState<File | null>(null);
  const [submittingPost, setSubmittingPost] = useState(false);

  // Delete confirmation
  const [postToDelete, setPostToDelete] = useState<number | null>(null);
  const [deletingPostId, setDeletingPostId] = useState<number | null>(null);

  // Comments
  const [expandedPostId, setExpandedPostId] = useState<number | null>(null);
  const [commentTexts, setCommentTexts] = useState<Record<number, string>>({});
  const [commentingPostId, setCommentingPostId] = useState<number | null>(null);

  // Profile modal
  const [selectedUser, setSelectedUser] = useState<UserStats | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [communityPosts, profile] = await Promise.all([
        getCommunityPosts(),
        getProfileIdentity().catch(() => null),
      ]);
      setAllPosts(communityPosts);
      setCurrentUser(profile);
    } catch (err) {
      console.error("Error fetching community data", err);
      setError("We couldn't load community posts right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const sortedPosts = useMemo(() => {
    return [...allPosts].sort((a, b) => {
      const tA = new Date(a.created_at).getTime();
      const tB = new Date(b.created_at).getTime();
      return sortBy === "recent" ? tB - tA : tA - tB;
    });
  }, [allPosts, sortBy]);

  const topContributors = useMemo(() => {
    const postCounts: Record<string, number> = {};
    allPosts.forEach((p) => {
      postCounts[p.author_username] = (postCounts[p.author_username] || 0) + 1;
    });
    return Object.entries(postCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));
  }, [allPosts]);

  const buildUserStats = useCallback(
    (username: string): UserStats => {
      const userPosts = allPosts.filter((p) => p.author_username === username);
      const commentCount = allPosts.reduce((acc, p) => {
        return (
          acc +
          (p.comments?.filter((c) => c.author_username === username).length ??
            0)
        );
      }, 0);
      const dates: string[] = [
        ...userPosts.map((p) => p.created_at),
        ...allPosts.flatMap(
          (p) =>
            p.comments
              ?.filter((c) => c.author_username === username)
              .map((c) => c.created_at) ?? [],
        ),
      ];
      dates.sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
      return {
        username,
        postCount: userPosts.length,
        commentCount,
        lastActive: dates[0] ?? null,
      };
    },
    [allPosts],
  );

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!newPostText.trim() && !newPostImage) return;
    setSubmittingPost(true);
    try {
      await postCreateCommunityPost({
        content: newPostText.trim(),
        image: newPostImage,
      });
      setNewPostText("");
      setNewPostImage(null);
      toast.success(
        "Post submitted! It will appear in the public feed once reviewed by moderation.",
      );
      const refreshed = await getCommunityPosts();
      setAllPosts(refreshed);
    } catch (err) {
      console.error("Failed to create post", err);
      toast.error("Failed to submit post. Please try again.");
    } finally {
      setSubmittingPost(false);
    }
  };

  const confirmDeletePost = async () => {
    if (postToDelete === null) return;
    const id = postToDelete;
    setDeletingPostId(id);
    try {
      await deleteCommunityPost(id);
      setAllPosts((prev) => prev.filter((p) => p.id !== id));
      toast.success("Post deleted.");
      setPostToDelete(null);
    } catch (err) {
      console.error("Failed to delete post", err);
      toast.error("Could not delete post. Please try again.");
    } finally {
      setDeletingPostId(null);
    }
  };

  const handlePostComment = async (postId: number) => {
    if (commentingPostId === postId) return;
    const text = (commentTexts[postId] ?? "").trim();
    if (!text) return;
    setCommentingPostId(postId);
    try {
      const responseComment = await postComment(postId, { content: text });
      const newComment: CommunityComment = {
        ...responseComment,
        author_username:
          responseComment.author_username || currentUser?.username || "Member",
        created_at: responseComment.created_at || new Date().toISOString(),
      };
      setAllPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, comments: [...(p.comments ?? []), newComment] }
            : p,
        ),
      );
      setCommentTexts((prev) => ({ ...prev, [postId]: "" }));
    } catch (err) {
      console.error("Failed to post comment", err);
      toast.error(
        "Failed to post comment. Please check your connection and try again.",
      );
    } finally {
      setCommentingPostId(null);
    }
  };

  const loginUrl = buildLoginRedirectUrl("/community");

  return (
    <>
      {/* Member Profile Dialog (Radix) */}
      <Dialog
        open={Boolean(selectedUser)}
        onOpenChange={(open) => {
          if (!open) setSelectedUser(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          {selectedUser ? (
            <div className="flex flex-col items-center gap-4 text-center pt-2">
              <AvatarBadge name={selectedUser.username} size="lg" />
              <DialogHeader className="items-center text-center">
                <DialogTitle>{selectedUser.username}</DialogTitle>
                <DialogDescription>{BRAND_NAME} Community Member</DialogDescription>
              </DialogHeader>

              <div className="grid w-full grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-muted/40 p-3">
                  <p className="text-2xl font-bold tabular-nums text-foreground">
                    {selectedUser.postCount}
                  </p>
                  <p className="text-xs font-medium text-muted-foreground">
                    Posts
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-muted/40 p-3">
                  <p className="text-2xl font-bold tabular-nums text-foreground">
                    {selectedUser.commentCount}
                  </p>
                  <p className="text-xs font-medium text-muted-foreground">
                    Comments
                  </p>
                </div>
              </div>

              {selectedUser.lastActive ? (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Last active {formatDate(selectedUser.lastActive)}</span>
                </div>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Delete Post Confirmation */}
      <ConfirmDialog
        open={postToDelete !== null}
        onOpenChange={(open) => {
          if (!open && deletingPostId === null) setPostToDelete(null);
        }}
        title="Delete post?"
        description="This permanently removes your post and its comments from the community feed."
        confirmLabel="Delete Post"
        variant="destructive"
        isLoading={deletingPostId !== null}
        onConfirm={() => void confirmDeletePost()}
      />

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 pt-28 pb-20 text-foreground">
        {/* Header */}
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            {BRAND_NAME} Community
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Wellness Discussions
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Share progress, ask practical nutrition questions, and support
            fellow members in a moderated space.
          </p>
        </header>

        {/* Sort bar */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Sort:
          </span>
          {(
            [
              { key: "recent", label: "Most Recent" },
              { key: "oldest", label: "Oldest First" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSortBy(opt.key)}
              aria-pressed={sortBy === opt.key}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                sortBy === opt.key
                  ? "border-border bg-secondary text-foreground"
                  : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {opt.label}
            </button>
          ))}
        </div>

        {/* Feed + Sidebar */}
        <div className="flex flex-col items-start gap-6 lg:flex-row">
          <div className="flex w-full min-w-0 flex-1 flex-col gap-5">
            {/* Composer (Authenticated) OR Sign-in CTA (Guest) */}
            {currentUser ? (
              <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                <form
                  onSubmit={handleCreatePost}
                  className="flex flex-col gap-4"
                >
                  <div className="flex items-start gap-3">
                    <AvatarBadge
                      name={currentUser.username}
                      src={currentUser.avatarUrl}
                      size="md"
                    />
                    <Textarea
                      value={newPostText}
                      onChange={(e) => setNewPostText(e.target.value)}
                      placeholder="Share your progress, recipe idea, or question..."
                      aria-label="Write a community post"
                      rows={3}
                      className="flex-1 resize-none"
                    />
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:pl-12">
                    <FileUploadDropzone
                      id="public-community-image"
                      variant="inline"
                      buttonText="Attach Image"
                      maxSizeMB={5}
                      value={newPostImage}
                      onChange={setNewPostImage}
                      removeAriaLabel="Remove image"
                    />
                    <Button
                      type="submit"
                      disabled={
                        (!newPostText.trim() && !newPostImage) || submittingPost
                      }
                      isLoading={submittingPost}
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      Post
                    </Button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-card-foreground">
                    Join the conversation
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Sign in to publish posts, attach progress photos, and reply
                    to community discussions.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link href={loginUrl}>
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      Sign in
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/register">Create Account</Link>
                  </Button>
                </div>
              </div>
            )}

            {/* Feed */}
            {error ? (
              <ErrorState
                title="Could not load community feed"
                message={error}
                onRetry={() => void loadData()}
              />
            ) : loading ? (
              <div className="flex items-center justify-center gap-3 py-16 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin text-brand" />
                <span className="text-sm">Loading posts...</span>
              </div>
            ) : sortedPosts.length === 0 ? (
              <EmptyState
                icon={<MessageSquare className="h-6 w-6" aria-hidden="true" />}
                title="No community posts yet"
                description="Once members share posts and they pass moderation, they will appear here."
              />
            ) : (
              sortedPosts.map((post) => {
                const isExpanded = expandedPostId === post.id;
                const isOwn = currentUser?.username === post.author_username;
                const commentText = commentTexts[post.id] ?? "";
                const commentCount = post.comments?.length ?? 0;

                return (
                  <article
                    key={post.id}
                    className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
                  >
                    <div className="px-5 pt-5 pb-4">
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2">
                          <UserChip
                            username={post.author_username}
                            onClick={() =>
                              setSelectedUser(
                                buildUserStats(post.author_username),
                              )
                            }
                          />
                          <span
                            className="shrink-0 text-xs text-muted-foreground"
                            aria-hidden="true"
                          >
                            ·
                          </span>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {formatDate(post.created_at)}
                          </span>
                        </div>
                        {isOwn ? (
                          <button
                            type="button"
                            onClick={() => setPostToDelete(post.id)}
                            disabled={deletingPostId === post.id}
                            aria-label="Delete post"
                            title="Delete post"
                            className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>

                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-card-foreground">
                        {post.content}
                      </p>

                      {post.image_url ? (
                        <div className="mt-3 overflow-hidden rounded-lg border border-border">
                          <img
                            src={resolveApiUrl(post.image_url)}
                            alt="Post attachment"
                            className="max-h-80 w-full object-cover"
                          />
                        </div>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-4 border-t border-border bg-muted/30 px-5 py-3">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedPostId(isExpanded ? null : post.id)
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                      >
                        <MessageSquare className="h-4 w-4" aria-hidden="true" />
                        {commentCount} Comment{commentCount !== 1 ? "s" : ""}
                        {isExpanded ? (
                          <ChevronUp className="ml-0.5 h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="ml-0.5 h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    {isExpanded ? (
                      <div className="flex flex-col gap-4 border-t border-border bg-background/50 px-5 py-4">
                        {commentCount > 0 ? (
                          <div className="flex flex-col gap-3">
                            {post.comments!.map((comment) => (
                              <div key={comment.id} className="flex gap-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedUser(
                                      buildUserStats(comment.author_username),
                                    )
                                  }
                                  className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                  aria-label={`View ${comment.author_username}'s profile`}
                                >
                                  <AvatarBadge
                                    name={comment.author_username}
                                    size="sm"
                                  />
                                </button>
                                <div className="flex-1 rounded-xl border border-border/60 bg-muted/40 px-3.5 py-2.5">
                                  <div className="mb-1 flex items-center justify-between gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelectedUser(
                                          buildUserStats(
                                            comment.author_username,
                                          ),
                                        )
                                      }
                                      className="text-xs font-semibold text-foreground transition-colors hover:text-brand"
                                    >
                                      {comment.author_username}
                                    </button>
                                    <span className="text-xs text-muted-foreground">
                                      {formatDate(comment.created_at)}
                                    </span>
                                  </div>
                                  <p className="whitespace-pre-wrap text-sm text-foreground/85">
                                    {comment.content}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            No comments yet. Be the first to reply.
                          </p>
                        )}

                        {currentUser ? (
                          <div className="flex items-end gap-2 pt-1">
                            {currentUser.avatarUrl ? (
                              <AvatarBadge
                                name={currentUser.username}
                                src={currentUser.avatarUrl}
                                size="sm"
                              />
                            ) : (
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-muted">
                                <User
                                  className="h-3.5 w-3.5 text-muted-foreground"
                                  aria-hidden="true"
                                />
                              </span>
                            )}
                            <div className="flex flex-1 items-end gap-2">
                              <Textarea
                                value={commentText}
                                onChange={(e) =>
                                  setCommentTexts((prev) => ({
                                    ...prev,
                                    [post.id]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (
                                    e.key === "Enter" &&
                                    !e.shiftKey &&
                                    commentingPostId !== post.id
                                  ) {
                                    e.preventDefault();
                                    void handlePostComment(post.id);
                                  }
                                }}
                                aria-label="Write a comment"
                                placeholder="Write a comment (Enter to send)"
                                rows={1}
                                className="min-h-10 flex-1 resize-none py-2 text-sm"
                              />
                              <Button
                                type="button"
                                size="icon"
                                aria-label="Send comment"
                                onClick={() => void handlePostComment(post.id)}
                                disabled={
                                  !commentText.trim() ||
                                  commentingPostId === post.id
                                }
                              >
                                {commentingPostId === post.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Send className="h-4 w-4" aria-hidden="true" />
                                )}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            <Link
                              href={loginUrl}
                              className="font-semibold text-brand underline underline-offset-4"
                            >
                              Sign in
                            </Link>{" "}
                            to post a comment.
                          </p>
                        )}
                      </div>
                    ) : null}
                  </article>
                );
              })
            )}
          </div>

          {/* Right Sidebar */}
          <aside className="flex w-full shrink-0 flex-col gap-5 lg:w-72">
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-2.5">
              <h2 className="flex items-center gap-2 text-sm font-bold text-card-foreground">
                <Users className="h-4 w-4 text-brand" aria-hidden="true" />
                About This Community
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                A moderated {BRAND_NAME} space for sharing nutrition habits,
                recipe ideas, and steady progress alongside fellow members.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-2.5">
              <h2 className="text-sm font-bold text-card-foreground">
                Community Guidelines
              </h2>
              <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground">
                <li>Be respectful and constructive.</li>
                <li>No medical diagnosis — consult a qualified professional.</li>
                <li>Keep discussions evidence-based.</li>
                <li>No spam or unsolicited promotions.</li>
              </ol>
            </div>

            {topContributors.length > 0 ? (
              <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-3">
                <h2 className="text-sm font-bold text-card-foreground">
                  Top Contributors
                </h2>
                <ul className="space-y-3">
                  {topContributors.map((u) => (
                    <li key={u.name}>
                      <button
                        type="button"
                        onClick={() => setSelectedUser(buildUserStats(u.name))}
                        className="group flex w-full items-center gap-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <AvatarBadge name={u.name} size="md" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-card-foreground transition-colors group-hover:text-brand">
                            {u.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {u.count} post{u.count !== 1 ? "s" : ""}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </aside>
        </div>
      </div>
    </>
  );
}
