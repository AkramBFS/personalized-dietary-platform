"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  Calendar,
  Eye,
  Loader2,
  Mail,
  Search,
  Shield,
  Trash2,
  UserCircle,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { PaginationControls } from "@/components/ui/PaginationControls";
import { formatCurrency, formatDate } from "@/lib/formatters";
import {
  banUser,
  deleteUser,
  getAdminUserDetail,
  getAdminUsers,
  type AdminUser,
  type AdminUserDetail,
} from "@/lib/admin";

const PAGE_SIZE = 15;
const VALID_ROLES = new Set(["all", "client", "nutritionist", "high_admin"]);

function getDisplayRole(role?: string): string {
  if (!role) return "Unknown";
  if (role === "high_admin") return "Admin";
  return role.replace(/_/g, " ");
}

function AdminUsersPageInner() {
  const searchParams = useSearchParams();
  const initialRoleParam = searchParams.get("role") ?? "all";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>(
    VALID_ROLES.has(initialRoleParam) ? initialRoleParam : "all",
  );
  const [page, setPage] = useState(1);

  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [userDetails, setUserDetails] = useState<
    (AdminUserDetail & { is_staff?: boolean }) | null
  >(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [userToBan, setUserToBan] = useState<AdminUser | null>(null);
  const [isBanning, setIsBanning] = useState(false);

  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const param = searchParams.get("role");
    if (param && VALID_ROLES.has(param)) {
      setRoleFilter(param);
      setPage(1);
    }
  }, [searchParams]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch {
      setError("We couldn't load the user directory. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users
      .filter((user) => {
        const matchesQuery =
          !q ||
          user.username.toLowerCase().includes(q) ||
          user.email.toLowerCase().includes(q);
        const matchesRole = roleFilter === "all" || user.role === roleFilter;
        return matchesQuery && matchesRole;
      })
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
  }, [users, query, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedUsers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const handleViewDetails = async (user: AdminUser) => {
    setSelectedUser(user);
    setUserDetails(null);
    setDetailsLoading(true);
    try {
      const data = await getAdminUserDetail(user.id);
      setUserDetails(data as AdminUserDetail & { is_staff?: boolean });
    } catch {
      setUserDetails(null);
    } finally {
      setDetailsLoading(false);
    }
  };

  const confirmBanToggle = async () => {
    if (!userToBan) return;
    setIsBanning(true);
    const nextIsActive = !userToBan.is_active;
    try {
      // Backend expects `is_banned: true` when banning an active user (`user.is_active`)
      await banUser(userToBan.id, userToBan.is_active);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userToBan.id ? { ...u, is_active: nextIsActive } : u,
        ),
      );
      setSelectedUser((prev) =>
        prev && prev.id === userToBan.id
          ? { ...prev, is_active: nextIsActive }
          : prev,
      );
      setUserDetails((prev) =>
        prev && prev.id === userToBan.id
          ? { ...prev, is_active: nextIsActive }
          : prev,
      );
      toast.success(
        nextIsActive ? "User account unbanned." : "User account banned.",
      );
      setUserToBan(null);
    } catch {
      toast.error(
        `Could not ${userToBan.is_active ? "ban" : "unban"} this user.`,
      );
    } finally {
      setIsBanning(false);
    }
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    try {
      await deleteUser(userToDelete.id);
      setUsers((prev) => prev.filter((u) => u.id !== userToDelete.id));
      if (selectedUser?.id === userToDelete.id) {
        setSelectedUser(null);
        setUserDetails(null);
      }
      toast.success("User permanently deleted.");
      setUserToDelete(null);
    } catch {
      toast.error("Could not delete this user. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  const modalActiveState = userDetails?.is_active ?? selectedUser?.is_active ?? true;
  const hasRoleProfile = Boolean(
    (userDetails?.role === "client" && userDetails.client) ||
      (userDetails?.role === "nutritionist" && userDetails.nutritionist),
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <PageHeader
        title="User Management"
        description="Search accounts, filter by role, review clinical or specialist profiles, and manage account status."
      />

      {/* Responsive Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            className="pl-9"
            placeholder="Search by username or email..."
          />
        </div>

        <div className="w-full sm:w-48">
          <Select
            value={roleFilter}
            onValueChange={(value) => {
              setRoleFilter(value);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter users by role">
              <SelectValue placeholder="Filter by role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="client">Client</SelectItem>
              <SelectItem value="nutritionist">Nutritionist</SelectItem>
              <SelectItem value="high_admin">Admin</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {error ? (
        <ErrorState
          title="Could not load users"
          message={error}
          onRetry={() => void loadUsers()}
        />
      ) : (
        <Card className="overflow-hidden border-border shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Accounts ({filtered.length})
            </CardTitle>
          </CardHeader>

          <CardContent className="p-0 sm:p-6 sm:pt-0">
            {/* Mobile Cards */}
            <div className="divide-y divide-border md:hidden">
              {loading ? (
                <div className="space-y-3 p-4">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-28 w-full rounded-xl" />
                  ))}
                </div>
              ) : paginatedUsers.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={<Users className="h-6 w-6" aria-hidden="true" />}
                    title="No users found"
                    description="Try clearing your search query or switching the role filter."
                  />
                </div>
              ) : (
                paginatedUsers.map((user) => (
                  <div key={user.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {user.username}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {user.email}
                        </p>
                      </div>
                      <StatusBadge
                        status={user.is_active ? "active" : "banned"}
                        label={user.is_active ? "Active" : "Banned"}
                        tone={user.is_active ? "success" : "danger"}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="capitalize">
                        {getDisplayRole(user.role)}
                      </span>
                      <span>Joined {formatDate(user.created_at)}</span>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleViewDetails(user)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        View
                      </Button>
                      <Button
                        type="button"
                        variant={user.is_active ? "destructive" : "outline"}
                        size="sm"
                        onClick={() => setUserToBan(user)}
                      >
                        {user.is_active ? "Ban" : "Unban"}
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>Username</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableSkeletonRows columns={6} rows={6} />
                  ) : paginatedUsers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-10">
                        <EmptyState
                          icon={<Users className="h-6 w-6" aria-hidden="true" />}
                          title="No users match your filters"
                          description="Try adjusting the search text or role selection."
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-semibold text-foreground">
                          {user.username}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {user.email}
                        </TableCell>
                        <TableCell className="capitalize">
                          {getDisplayRole(user.role)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            status={user.is_active ? "active" : "banned"}
                            label={user.is_active ? "Active" : "Banned"}
                            tone={user.is_active ? "success" : "danger"}
                          />
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(user.created_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => void handleViewDetails(user)}
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              View
                            </Button>
                            <Button
                              type="button"
                              variant={
                                user.is_active ? "destructive" : "outline"
                              }
                              size="sm"
                              onClick={() => setUserToBan(user)}
                            >
                              {user.is_active ? "Ban" : "Unban"}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {filtered.length > PAGE_SIZE ? (
              <div className="border-t border-border p-4">
                <PaginationControls
                  currentPage={safePage}
                  totalPages={totalPages}
                  totalItems={filtered.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                />
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}

      {/* User Detail Dialog */}
      <Dialog
        open={selectedUser !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedUser(null);
            setUserDetails(null);
          }
        }}
      >
        <DialogContent
          className="max-h-[90vh] max-w-2xl overflow-y-auto"
          data-lenis-prevent
        >
          <DialogHeader>
            <div className="flex items-center gap-3 pr-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                <UserCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <DialogTitle>{selectedUser?.username}</DialogTitle>
                <DialogDescription className="font-mono text-xs">
                  User ID #{selectedUser?.id}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {detailsLoading ? (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-3 gap-3">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
              <Skeleton className="h-36 w-full rounded-xl" />
            </div>
          ) : userDetails ? (
            <Tabs defaultValue="account" className="w-full pt-2">
              <TabsList className="mb-4">
                <TabsTrigger value="account">Account</TabsTrigger>
                {hasRoleProfile ? (
                  <TabsTrigger value="profile">Role Profile</TabsTrigger>
                ) : null}
              </TabsList>

              <TabsContent value="account" className="mt-0 space-y-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-border bg-muted/30 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                      Role
                    </p>
                    <p className="mt-1 font-semibold capitalize text-foreground">
                      {getDisplayRole(userDetails.role)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/30 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                      Status
                    </p>
                    <div className="mt-1">
                      <StatusBadge
                        status={modalActiveState ? "active" : "banned"}
                        label={modalActiveState ? "Active" : "Banned"}
                        tone={modalActiveState ? "success" : "danger"}
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/30 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      Joined
                    </p>
                    <p className="mt-1 font-semibold text-foreground">
                      {formatDate(userDetails.created_at)}
                    </p>
                  </div>
                </div>

                <dl className="divide-y divide-border rounded-xl border border-border bg-card px-4 text-sm">
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="flex items-center gap-1.5 text-muted-foreground">
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      Email
                    </dt>
                    <dd className="break-all font-medium text-foreground">
                      {userDetails.email}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-muted-foreground">Username</dt>
                    <dd className="font-medium text-foreground">
                      {userDetails.username}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-muted-foreground">Staff Access</dt>
                    <dd>
                      <Badge variant="secondary" className="font-mono text-xs">
                        {userDetails.is_staff ? "Yes" : "No"}
                      </Badge>
                    </dd>
                  </div>
                </dl>
              </TabsContent>

              {hasRoleProfile ? (
                <TabsContent value="profile" className="mt-0 space-y-4">
                  {userDetails.role === "client" && userDetails.client ? (
                    <>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                          <p className="text-xs text-muted-foreground">Age</p>
                          <p className="mt-0.5 text-lg font-bold text-foreground">
                            {userDetails.client.age ?? "—"}
                          </p>
                        </div>
                        <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                          <p className="text-xs text-muted-foreground">
                            Weight
                          </p>
                          <p className="mt-0.5 text-lg font-bold text-foreground">
                            {userDetails.client.weight
                              ? `${userDetails.client.weight} kg`
                              : "—"}
                          </p>
                        </div>
                        <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                          <p className="text-xs text-muted-foreground">
                            Height
                          </p>
                          <p className="mt-0.5 text-lg font-bold text-foreground">
                            {userDetails.client.height
                              ? `${userDetails.client.height} cm`
                              : "—"}
                          </p>
                        </div>
                        <div className="rounded-xl border border-border bg-muted/30 p-3 text-center">
                          <p className="text-xs text-muted-foreground">BMI</p>
                          <p className="mt-0.5 text-lg font-bold text-brand">
                            {userDetails.client.bmi ?? "—"}
                          </p>
                        </div>
                      </div>
                      <div className="rounded-xl border border-border bg-muted/20 p-4 text-sm">
                        <p className="font-semibold text-foreground">
                          Health History
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                          {userDetails.client.health_history ||
                            "No health history recorded."}
                        </p>
                      </div>
                    </>
                  ) : null}

                  {userDetails.role === "nutritionist" &&
                  userDetails.nutritionist ? (
                    <>
                      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="rounded-xl border border-border bg-muted/30 p-3.5">
                          <dt className="text-xs text-muted-foreground">
                            Specialization
                          </dt>
                          <dd className="mt-1 font-semibold text-foreground">
                            {userDetails.nutritionist.specialization?.name ||
                              "Not set"}
                          </dd>
                        </div>
                        <div className="rounded-xl border border-border bg-muted/30 p-3.5">
                          <dt className="text-xs text-muted-foreground">
                            Experience
                          </dt>
                          <dd className="mt-1 font-semibold text-foreground">
                            {userDetails.nutritionist.years_experience != null
                              ? `${userDetails.nutritionist.years_experience} years`
                              : "Not set"}
                          </dd>
                        </div>
                        <div className="rounded-xl border border-border bg-muted/30 p-3.5">
                          <dt className="text-xs text-muted-foreground">
                            Consultation Rate
                          </dt>
                          <dd className="mt-1 font-semibold text-brand">
                            {userDetails.nutritionist.consultation_price != null
                              ? `${formatCurrency(userDetails.nutritionist.consultation_price)}/session`
                              : "Not set"}
                          </dd>
                        </div>
                      </dl>
                      <div className="rounded-xl border border-border bg-muted/20 p-4 text-sm">
                        <p className="font-semibold text-foreground">
                          Professional Bio
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                          {userDetails.nutritionist.bio || "No bio provided."}
                        </p>
                      </div>
                    </>
                  ) : null}
                </TabsContent>
              ) : null}
            </Tabs>
          ) : (
            <div className="py-6">
              <ErrorState
                title="Could not load account details"
                message="Failed to retrieve detailed profile data for this user."
                onRetry={
                  selectedUser
                    ? () => void handleViewDetails(selectedUser)
                    : undefined
                }
              />
            </div>
          )}

          <DialogFooter className="flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSelectedUser(null);
                setUserDetails(null);
              }}
            >
              Close
            </Button>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant={modalActiveState ? "outline" : "default"}
                disabled={detailsLoading || !selectedUser}
                onClick={() => {
                  if (selectedUser) {
                    setUserToBan({
                      ...selectedUser,
                      is_active: modalActiveState,
                    });
                  }
                }}
              >
                {modalActiveState ? "Ban User" : "Unban User"}
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={detailsLoading || !selectedUser}
                onClick={() => {
                  if (selectedUser) setUserToDelete(selectedUser);
                }}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete Permanently
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ban / Unban Confirmation */}
      <ConfirmDialog
        open={userToBan !== null}
        onOpenChange={(open) => {
          if (!open && !isBanning) setUserToBan(null);
        }}
        title={
          userToBan?.is_active ? "Ban user account?" : "Unban user account?"
        }
        description={
          userToBan?.is_active
            ? `Banning ${userToBan.username} will immediately revoke their access to SVMB.`
            : `Restoring ${userToBan?.username ?? "this user"} will allow them to sign in again.`
        }
        confirmLabel={userToBan?.is_active ? "Ban User" : "Unban User"}
        variant={userToBan?.is_active ? "destructive" : "default"}
        isLoading={isBanning}
        onConfirm={() => void confirmBanToggle()}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={userToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setUserToDelete(null);
        }}
        title="Delete user permanently?"
        description={
          userToDelete
            ? `Are you sure you want to permanently delete "${userToDelete.username}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Permanently"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={() => void confirmDeleteUser()}
      />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[360px] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-brand" />
        </div>
      }
    >
      <AdminUsersPageInner />
    </Suspense>
  );
}
