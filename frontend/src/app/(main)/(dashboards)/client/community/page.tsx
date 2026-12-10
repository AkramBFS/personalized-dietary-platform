"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ExternalLink,
  Heart,
  Loader2,
  MessageCircle,
  MessageSquare,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardFooter } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { FileUploadDropzone } from "@/components/ui/FileUploadDropzone";
import {
  deleteCommunityPost,
  getClientOwnPosts,
  postCreateCommunityPost,
  type CommunityPost,
} from "@/lib/client/service";
import { resolveApiUrl } from "@/lib/api";
import { formatDate } from "@/lib/formatters";

type CommunityPostWithLikes = CommunityPost & {
  likes_count?: number;
};

export default function CommunityDashboardPage() {
  const [posts, setPosts] = useState<CommunityPostWithLikes[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newPost, setNewPost] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);
  const [postToDelete, setPostToDelete] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const fetchedPosts = await getClientOwnPosts();
      setPosts(Array.isArray(fetchedPosts) ? fetchedPosts : []);
    } catch (err) {
      console.error("Failed to fetch posts:", err);
      setError("We couldn't load your community posts. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPosts();
  }, [fetchPosts]);

  const confirmDeletePost = async () => {
    if (postToDelete === null) return;
    setDeleting(true);
    try {
      await deleteCommunityPost(postToDelete);
      setPosts((prev) => prev.filter((p) => p.id !== postToDelete));
      toast.success("Post deleted.");
      setPostToDelete(null);
    } catch (err) {
      console.error("Error deleting post:", err);
      toast.error("Could not delete this post. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPost.trim() && !imageFile) return;
    setSubmitting(true);
    try {
      await postCreateCommunityPost({
        content: newPost.trim(),
        image: imageFile,
      });
      toast.success("Post submitted and is pending moderation.");
      setNewPost("");
      setImageFile(null);
      await fetchPosts();
    } catch (err) {
      console.error("Error creating post:", err);
      toast.error("We couldn't submit your post. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="My Community Posts"
        description="Publish updates to the SVMB community and track moderation status."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/community">
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Public Community
            </Link>
          </Button>
        }
      />

      <Card className="shadow-xs">
        <CardContent className="p-5">
          <form onSubmit={handlePost} className="flex flex-col gap-4">
            <Textarea
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
              aria-label="Share a community post"
              placeholder="Share a milestone, recipe idea, or question with the SVMB community..."
              rows={3}
              className="resize-none"
            />

            {imagePreview ? (
              <div className="relative w-fit overflow-hidden rounded-lg border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagePreview}
                  alt="Selected post attachment preview"
                  className="max-h-40 w-auto object-cover"
                />
                <button
                  type="button"
                  onClick={() => setImageFile(null)}
                  aria-label="Remove image"
                  title="Remove image"
                  className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm transition-colors hover:bg-destructive hover:text-destructive-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : null}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <FileUploadDropzone
                id="client-community-image"
                variant="inline"
                buttonText="Attach Image"
                maxSizeMB={5}
                value={imageFile}
                onChange={setImageFile}
                removeAriaLabel="Remove image"
              />
              <Button
                type="submit"
                disabled={(!newPost.trim() && !imageFile) || submitting}
                isLoading={submitting}
              >
                {!submitting ? (
                  <Send className="h-4 w-4" aria-hidden="true" />
                ) : null}
                Share Post
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h2 className="border-b border-border pb-2 text-lg font-semibold text-foreground">
          My Recent Posts
        </h2>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-7 w-7 animate-spin text-brand" />
          </div>
        ) : error ? (
          <ErrorState
            title="Could not load posts"
            message={error}
            onRetry={() => void fetchPosts()}
          />
        ) : posts.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="h-6 w-6" aria-hidden="true" />}
            title="No posts yet"
            description="Write your first post above to share progress or ask a question."
          />
        ) : (
          posts.map((post) => {
            const imageUrl = resolveApiUrl(post.image_url);
            return (
              <Card key={post.id} className="overflow-hidden shadow-xs">
                <CardContent className="p-5">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand/15 text-xs font-bold text-brand">
                        Me
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {post.author_username}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(post.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={post.status || "pending"} />
                      <button
                        type="button"
                        onClick={() => setPostToDelete(post.id)}
                        className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        title="Delete post"
                        aria-label="Delete post"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-card-foreground">
                    {post.content}
                  </p>

                  {imageUrl ? (
                    <div className="mt-4 overflow-hidden rounded-lg border border-border">
                      <Image
                        unoptimized
                        src={imageUrl}
                        alt="Post attachment"
                        width={800}
                        height={400}
                        className="max-h-80 w-full object-cover"
                      />
                    </div>
                  ) : null}
                </CardContent>
                <CardFooter className="flex gap-4 border-t border-border bg-muted/30 px-5 py-3 text-xs font-medium text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                    {post.likes_count || 0} Likes
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {post.comments?.length || 0} Comments
                  </span>
                </CardFooter>
              </Card>
            );
          })
        )}
      </div>

      <ConfirmDialog
        open={postToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setPostToDelete(null);
        }}
        title="Delete post?"
        description="Are you sure you want to delete this post? This action cannot be undone."
        confirmLabel="Delete Post"
        variant="destructive"
        isLoading={deleting}
        onConfirm={() => void confirmDeletePost()}
      />
    </div>
  );
}
