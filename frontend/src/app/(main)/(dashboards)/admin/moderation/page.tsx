"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Eye, Flag, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { TableSkeletonRows } from "@/components/ui/TableSkeleton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { getUserFacingErrorMessage } from "@/lib/errorMessages";
import { formatDate } from "@/lib/formatters";
import {
  approvePost,
  deletePost,
  getModerationPosts,
  rejectPost,
  type ModerationPost,
} from "@/lib/admin";
import { resolveApiUrl } from "@/lib/api";

type StatusFilter = "all" | "draft" | "approved" | "rejected";

function postStatusMeta(status: ModerationPost["status"]): {
  label: string;
  tone: "warning" | "success" | "danger";
} {
  if (status === "approved") return { label: "Approved", tone: "success" };
  if (status === "rejected") return { label: "Rejected", tone: "danger" };
  return { label: "Pending", tone: "warning" };
}

export default function AdminModerationPage() {
  const [posts, setPosts] = useState<ModerationPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [selectedPost, setSelectedPost] = useState<ModerationPost | null>(null);
  const [postToDelete, setPostToDelete] = useState<ModerationPost | null>(null);
  const [activeAction, setActiveAction] = useState<
    "approve" | "reject" | "delete" | null
  >(null);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getModerationPosts();
      setPosts(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      const msg = getUserFacingErrorMessage(
        err,
        "We couldn't load community posts. Please try again.",
      );
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  const filteredPosts = useMemo(() => {
    if (statusFilter === "all") return posts;
    return posts.filter((p) => p.status === statusFilter);
  }, [posts, statusFilter]);

  const handleApprovePost = async (postId: number) => {
    setActiveAction("approve");
    try {
      await approvePost(postId);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, status: "approved", is_approved: true } : p,
        ),
      );
      setSelectedPost(null);
      toast.success("Post approved and published.");
    } catch (err: unknown) {
      toast.error(getUserFacingErrorMessage(err, "Failed to approve post."));
    } finally {
      setActiveAction(null);
    }
  };

  const handleRejectPost = async (postId: number) => {
    setActiveAction("reject");
    try {
      await rejectPost(postId);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, status: "rejected", is_approved: false } : p,
        ),
      );
      setSelectedPost(null);
      toast.success("Post hidden from community feed.");
    } catch (err: unknown) {
      toast.error(getUserFacingErrorMessage(err, "Failed to reject post."));
    } finally {
      setActiveAction(null);
    }
  };

  const confirmDeletePost = async () => {
    if (!postToDelete) return;
    setActiveAction("delete");
    try {
      await deletePost(postToDelete.id);
      setPosts((prev) => prev.filter((p) => p.id !== postToDelete.id));
      if (selectedPost?.id === postToDelete.id) setSelectedPost(null);
      setPostToDelete(null);
      toast.success("Post permanently deleted.");
    } catch (err: unknown) {
      toast.error(getUserFacingErrorMessage(err, "Failed to delete post."));
    } finally {
      setActiveAction(null);
    }
  };

  const isBusy = activeAction !== null;

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <PageHeader
        title="Content Moderation"
        description="Approve, hide, or permanently remove user-submitted community posts."
      />

      <div
        className="flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="Filter posts by moderation status"
      >
        {(
          [
            { id: "all", label: `All (${posts.length})` },
            {
              id: "draft",
              label: `Pending (${posts.filter((p) => p.status === "draft").length})`,
            },
            {
              id: "approved",
              label: `Approved (${posts.filter((p) => p.status === "approved").length})`,
            },
            {
              id: "rejected",
              label: `Rejected (${posts.filter((p) => p.status === "rejected").length})`,
            },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                active
                  ? "border-brand bg-brand text-brand-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {error ? (
        <ErrorState
          title="Could not load moderation queue"
          message={error}
          onRetry={() => void loadPosts()}
        />
      ) : (
        <Card className="overflow-hidden border-border shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Community Posts</CardTitle>
          </CardHeader>

          <CardContent className="p-0 sm:p-6 sm:pt-0">
            {/* Mobile Cards */}
            <div className="divide-y divide-border md:hidden">
              {loading ? (
                <div className="space-y-3 p-4">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-28 w-full rounded-xl" />
                  ))}
                </div>
              ) : filteredPosts.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={<Flag className="h-6 w-6" aria-hidden="true" />}
                    title="No posts to moderate"
                    description="Community posts matching this filter will appear here."
                  />
                </div>
              ) : (
                filteredPosts.map((post) => {
                  const meta = postStatusMeta(post.status);
                  return (
                    <div key={post.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground">
                            @{post.author_username}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(post.created_at)}
                          </p>
                        </div>
                        <StatusBadge
                          status={post.status}
                          label={meta.label}
                          tone={meta.tone}
                        />
                      </div>
                      <p className="line-clamp-2 text-sm text-muted-foreground">
                        {post.content}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => setSelectedPost(post)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Review Post
                      </Button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>Content Preview</TableHead>
                    <TableHead>Author</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Posted</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableSkeletonRows columns={5} rows={5} />
                  ) : filteredPosts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10">
                        <EmptyState
                          icon={<Flag className="h-6 w-6" aria-hidden="true" />}
                          title="No posts to moderate"
                          description="Community submissions matching this status will appear here."
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredPosts.map((post) => {
                      const meta = postStatusMeta(post.status);
                      return (
                        <TableRow key={post.id}>
                          <TableCell className="max-w-md truncate font-medium text-foreground">
                            {post.content}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            @{post.author_username}
                          </TableCell>
                          <TableCell>
                            <StatusBadge
                              status={post.status}
                              label={meta.label}
                              tone={meta.tone}
                            />
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {formatDate(post.created_at)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedPost(post)}
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              Review
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Post Review Dialog */}
      <Dialog
        open={selectedPost !== null}
        onOpenChange={(open) => {
          if (!open && !isBusy) setSelectedPost(null);
        }}
      >
        <DialogContent
          className="max-h-[90vh] max-w-2xl overflow-y-auto"
          data-lenis-prevent
        >
          <DialogHeader>
            <DialogTitle>Post Review</DialogTitle>
            <DialogDescription>
              Review full post text and any attached image before taking action.
            </DialogDescription>
          </DialogHeader>

          {selectedPost ? (
            <div className="space-y-5 py-2">
              <dl className="grid grid-cols-2 gap-4 rounded-xl border border-border bg-muted/20 p-4 text-sm">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Author
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    @{selectedPost.author_username}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Posted
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {formatDate(selectedPost.created_at)}
                  </dd>
                </div>
              </dl>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Post Content
                </h3>
                <div className="whitespace-pre-wrap rounded-xl border border-border bg-muted/30 p-4 text-sm leading-relaxed text-foreground">
                  {selectedPost.content}
                </div>
              </div>

              {selectedPost.image_url ? (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Attached Image
                  </h3>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveApiUrl(selectedPost.image_url)}
                    alt="User post attachment"
                    className="max-h-80 w-auto rounded-xl border border-border object-contain"
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          <DialogFooter className="flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="destructive"
              disabled={isBusy || !selectedPost}
              onClick={() => {
                if (selectedPost) setPostToDelete(selectedPost);
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete Permanently
            </Button>

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={
                  isBusy || !selectedPost || selectedPost.status === "rejected"
                }
                isLoading={activeAction === "reject"}
                onClick={() =>
                  selectedPost && void handleRejectPost(selectedPost.id)
                }
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                Hide / Reject
              </Button>
              <Button
                type="button"
                disabled={
                  isBusy || !selectedPost || selectedPost.status === "approved"
                }
                isLoading={activeAction === "approve"}
                onClick={() =>
                  selectedPost && void handleApprovePost(selectedPost.id)
                }
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                Approve
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={postToDelete !== null}
        onOpenChange={(open) => {
          if (!open && activeAction !== "delete") setPostToDelete(null);
        }}
        title="Permanently delete community post?"
        description="This removes the post and its comments permanently. This action cannot be undone."
        confirmLabel="Delete Permanently"
        variant="destructive"
        isLoading={activeAction === "delete"}
        onConfirm={() => void confirmDeletePost()}
      />
    </div>
  );
}
