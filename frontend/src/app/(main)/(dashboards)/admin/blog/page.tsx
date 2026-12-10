"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { CardListSkeleton } from "@/components/ui/TableSkeleton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  createBlogArticle,
  deleteBlogArticle,
  getBlogArticles,
  updateBlogArticle,
  type BlogArticle,
} from "@/lib/admin";

export default function AdminBlogPage() {
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");

  const [articleToDelete, setArticleToDelete] = useState<BlogArticle | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  const loadArticles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getBlogArticles();
      setArticles(Array.isArray(data) ? data : []);
    } catch {
      setError("We couldn't load blog articles right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadArticles();
  }, [loadArticles]);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setCoverImage("");
    setContent("");
    setTags("");
  };

  const openNewEditor = () => {
    resetForm();
    setEditorOpen(true);
  };

  const openEditEditor = (article: BlogArticle) => {
    setEditingId(article.id);
    setTitle(article.title);
    setContent(article.content);
    setCoverImage(article.cover_image || "");
    setTags((article.tags || []).join(", "));
    setEditorOpen(true);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    resetForm();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error("Both title and article content are required.");
      return;
    }

    setSubmitting(true);
    const payload = {
      title: title.trim(),
      content: content.trim(),
      cover_image: coverImage.trim() || undefined,
      tags: tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    };

    try {
      if (editingId !== null) {
        await updateBlogArticle(editingId, payload);
        setArticles((prev) =>
          prev.map((a) => (a.id === editingId ? { ...a, ...payload } : a)),
        );
        toast.success("Article updated.");
      } else {
        await createBlogArticle(payload);
        const refreshed = await getBlogArticles();
        setArticles(Array.isArray(refreshed) ? refreshed : []);
        toast.success("Article published.");
      }
      closeEditor();
    } catch {
      toast.error(
        `Could not ${editingId !== null ? "update" : "publish"} article. Please try again.`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!articleToDelete) return;
    setDeleting(true);
    try {
      await deleteBlogArticle(articleToDelete.id);
      setArticles((prev) => prev.filter((a) => a.id !== articleToDelete.id));
      toast.success("Article deleted.");
      setArticleToDelete(null);
    } catch {
      toast.error("Could not delete this article. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <PageHeader
        title="Blog Management"
        description="Draft, edit, and publish educational nutrition articles shown on the SVMB blog."
        action={
          <Button type="button" onClick={openNewEditor}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Article
          </Button>
        }
      />

      {loading ? (
        <CardListSkeleton count={3} />
      ) : error ? (
        <ErrorState
          title="Could not load articles"
          message={error}
          onRetry={() => void loadArticles()}
        />
      ) : articles.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
          title="No blog articles published yet"
          description="Write your first nutrition article to share with SVMB visitors and members."
          actionLabel="New Article"
          onAction={openNewEditor}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {articles.map((article) => (
            <Card
              key={article.id}
              className="flex flex-col overflow-hidden border-border shadow-xs"
            >
              {article.cover_image ? (
                <div className="h-40 w-full overflow-hidden border-b border-border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={article.cover_image}
                    alt={article.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : null}
              <CardHeader className="pb-2">
                <CardTitle className="line-clamp-2 text-lg leading-snug">
                  {article.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between space-y-4">
                <p className="line-clamp-3 text-sm text-muted-foreground">
                  {article.content}
                </p>

                <div className="space-y-4">
                  {(article.tags ?? []).length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {(article.tags ?? []).map((tag) => (
                        <Badge
                          key={tag}
                          variant="secondary"
                          className="text-xs font-normal"
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  ) : null}

                  <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditEditor(article)}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setArticleToDelete(article)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Article Editor Dialog */}
      <Dialog
        open={editorOpen}
        onOpenChange={(open) => {
          if (!open && !submitting) closeEditor();
        }}
      >
        <DialogContent
          className="max-h-[90vh] max-w-3xl overflow-y-auto"
          data-lenis-prevent
        >
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>
                {editingId !== null ? "Edit Article" : "New Article"}
              </DialogTitle>
              <DialogDescription>
                {editingId !== null
                  ? "Update the title, metadata, or content of this published article."
                  : "Write and publish a new article to the SVMB blog."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5 py-5">
              <div className="space-y-2">
                <Label htmlFor="blog-title">
                  Article Title <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="blog-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Evidence-Based Hydration Habits"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="blog-cover-url">Cover Image URL</Label>
                  <Input
                    id="blog-cover-url"
                    type="url"
                    value={coverImage}
                    onChange={(e) => setCoverImage(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="blog-tags">Tags (comma-separated)</Label>
                  <Input
                    id="blog-tags"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="nutrition, hydration, habits"
                  />
                </div>
              </div>

              {coverImage.trim() ? (
                <div className="overflow-hidden rounded-xl border border-border bg-muted/30">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverImage.trim()}
                    alt="Cover preview"
                    className="max-h-48 w-full object-cover"
                  />
                </div>
              ) : null}

              <div className="space-y-2">
                <Tabs defaultValue="write" className="w-full">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <Label htmlFor="blog-content">
                      Article Content{" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <TabsList className="h-8">
                      <TabsTrigger value="write" className="px-3 text-xs">
                        Write
                      </TabsTrigger>
                      <TabsTrigger value="preview" className="px-3 text-xs">
                        Preview
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  <TabsContent value="write" className="mt-0">
                    <Textarea
                      id="blog-content"
                      required
                      rows={12}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Write your article here. Blank lines separate paragraphs..."
                    />
                  </TabsContent>

                  <TabsContent value="preview" className="mt-0">
                    <div className="min-h-[260px] space-y-3 rounded-xl border border-border bg-muted/20 p-5 text-sm leading-relaxed text-foreground">
                      {content.trim() ? (
                        content
                          .trim()
                          .split(/\n{2,}/)
                          .map((paragraph, idx) => (
                            <p key={idx} className="whitespace-pre-wrap">
                              {paragraph}
                            </p>
                          ))
                      ) : (
                        <p className="text-muted-foreground">
                          Nothing to preview yet. Write content in the Write tab.
                        </p>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            </div>

            <DialogFooter className="gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={closeEditor}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} isLoading={submitting}>
                {editingId !== null ? "Save Changes" : "Publish Article"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={articleToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setArticleToDelete(null);
        }}
        title="Delete blog article?"
        description={
          articleToDelete
            ? `Are you sure you want to permanently delete "${articleToDelete.title}"?`
            : ""
        }
        confirmLabel="Delete Article"
        variant="destructive"
        isLoading={deleting}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
