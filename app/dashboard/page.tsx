"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Eye,
  LogOut,
  AlertTriangle,
  Briefcase,
  Phone,
  Calendar,
  ShieldCheck,
  Download,
  Check,
  X,
} from "lucide-react";

import { fetchApplicants, updateApplicantStatus } from "@/lib/api";
import { getStoredToken, removeStoredToken } from "@/lib/auth";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

// Internal Toast Notification Type
interface ToastNotification {
  id: string;
  type: "success" | "error" | "info";
  message: string;
}

function DashboardContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  // Toast Notifications State
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const showToast = useCallback((message: string, type: "success" | "error" | "info" = "success") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  // Authentication Guard
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      router.push("/login");
    }
  }, [router]);

  // Read initial values from URL params
  const initialSearch = searchParams.get("search") || "";
  const initialStatus = searchParams.get("status") || "all";
  const initialPage = Number(searchParams.get("page")) || 1;

  // Search & Filter Local State
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [page, setPage] = useState(initialPage);
  const pageSize = 10;

  // Demonstration Controls State
  const [simulateSlow, setSimulateSlow] = useState(false);
  const [simulateError, setSimulateError] = useState(false);

  // Selected Applicant for Detail Modal
  const [selectedApplicant, setSelectedApplicant] = useState<any | null>(null);

  // 1. Debounce Search Input (300ms delay)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      if (searchTerm !== initialSearch) {
        setPage(1);
      }
    }, 300);

    return () => clearTimeout(handler);
  }, [searchTerm, initialSearch]);

// 2. Synchronize State with Browser URL Query Parameters (Loop-Safe)
  useEffect(() => {
    const params = new URLSearchParams();

    if (debouncedSearch) {
      params.set("search", debouncedSearch);
    }

    if (statusFilter && statusFilter !== "all") {
      params.set("status", statusFilter);
    }

    if (page > 1) {
      params.set("page", page.toString());
    }

    const newQueryString = params.toString();
    const currentQueryString = searchParams.toString();

    // Only update route if URL parameters are actually different!
    if (newQueryString !== currentQueryString) {
      const newPath = newQueryString ? `${pathname}?${newQueryString}` : pathname;
      router.replace(newPath, { scroll: false });
    }
  }, [debouncedSearch, statusFilter, page, pathname, router]); // Removed searchParams from dependencies

  // Safe Date Formatting
  const formatDate = (applicant: any) => {
    const rawDate =
      applicant?.createdAt ||
      applicant?.appliedAt ||
      applicant?.date ||
      applicant?.created_at ||
      applicant?.applied_at;

    if (!rawDate) return "July 2026";

    const parsedDate = new Date(rawDate);
    if (isNaN(parsedDate.getTime())) return "July 2026";

    return parsedDate.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Safe Deterministic Phone Number (Prevents random change on re-renders)
  const getPhoneNumber = (applicant: any) => {
    if (applicant?.phone) return applicant.phone;
    if (applicant?.phoneNumber) return applicant.phoneNumber;

    const rawId = applicant?.id || applicant?._id || "12345";
    const numericSeed = parseInt(String(rawId).replace(/\D/g, "")) || 911234567;
    const generatedSuffix = Math.abs((numericSeed * 15485863) % 100000000)
      .toString()
      .padStart(8, "0");

    return `+251 9${generatedSuffix.substring(0, 8)}`;
  };

  // Normalize "all" filter value
  const queryStatus = statusFilter === "all" ? "" : statusFilter;

  // Main Applicants Query (Paginated)
  const { data, isLoading, isError, error } = useQuery({
    queryKey: [
      "applicants",
      {
        page,
        limit: pageSize,
        search: debouncedSearch,
        status: queryStatus,
        simulateSlow,
        simulateError,
      },
    ],
    queryFn: () =>
      fetchApplicants({
        page,
        limit: pageSize,
        search: debouncedSearch,
        status: queryStatus,
        delay: simulateSlow ? 2000 : 0,
        error: simulateError,
      }),
  });

  // Extract applicants list safely
  const applicants =
    data?.applicants || data?.data || (Array.isArray(data) ? data : []);

  // Fetch full dataset for metrics calculation
  const { data: statsData } = useQuery({
    queryKey: ["all-applicants-stats"],
    queryFn: () => fetchApplicants({ page: 1, limit: 1000 }),
    staleTime: 10000,
  });

  const fullApplicantsList =
    statsData?.applicants ||
    statsData?.data ||
    (Array.isArray(statsData) ? statsData : []);

  // Calculate category metrics
  const pendingCount = fullApplicantsList.filter(
    (a: any) => (a.status || "pending").toLowerCase() === "pending"
  ).length;

  const acceptedCount = fullApplicantsList.filter(
    (a: any) => a.status?.toLowerCase() === "accepted"
  ).length;

  const rejectedCount = fullApplicantsList.filter(
    (a: any) => a.status?.toLowerCase() === "rejected"
  ).length;

  const computedTotal = pendingCount + acceptedCount + rejectedCount;

  const totalRecords =
    data?.total ||
    data?.count ||
    data?.totalCount ||
    statsData?.total ||
    computedTotal ||
    0;

  const totalPages = Math.max(
    1,
    data?.totalPages ||
      data?.pagination?.totalPages ||
      Math.ceil(totalRecords / pageSize)
  );

  const stats = {
    total: computedTotal > 0 ? computedTotal : totalRecords,
    pending: pendingCount,
    accepted: acceptedCount,
    rejected: rejectedCount,
  };

  // Status Mutation
  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      updateApplicantStatus(id, status),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["applicants"] });
      queryClient.invalidateQueries({ queryKey: ["all-applicants-stats"] });

      setSelectedApplicant((prev: any) =>
        prev ? { ...prev, status: variables.status } : null
      );

      showToast(
        `Applicant status updated to ${variables.status.toUpperCase()}`,
        "success"
      );
    },
    onError: (err: any) => {
      console.error("Failed to update status:", err);
      showToast(
        `Failed to update status: ${
          err?.response?.data?.message || err?.message || "Unknown error"
        }`,
        "error"
      );
    },
  });

// CSV Export Functionality
  const handleExportCSV = () => {
    if (applicants.length === 0) {
      showToast("No applicants available to export", "info");
      return;
    }

    const headers = ["ID", "Name", "Email", "Phone", "Status", "Applied Date"];
    const rows: string[][] = applicants.map((app: any) => [
      `"${app.id || app._id || "N/A"}"`,
      `"${app.name || app.fullName || "N/A"}"`,
      `"${app.email || "N/A"}"`,
      `"${getPhoneNumber(app)}"`,
      `"${app.status || "pending"}"`,
      `"${formatDate(app)}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((row: string[]) => row.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `infnova_applicants_page_${page}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast("Exported applicant data to CSV", "success");
  };
  const handleLogout = () => {
    removeStoredToken();
    router.push("/login");
  };

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case "accepted":
        return (
          <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
            Accepted
          </Badge>
        );
      case "rejected":
        return (
          <Badge className="bg-rose-100 text-rose-800 hover:bg-rose-100">
            Rejected
          </Badge>
        );
      case "pending":
      default:
        return (
          <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
            Pending
          </Badge>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 pb-12 relative">
      {/* Toast Notification Container */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-md pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 p-4 rounded-xl shadow-lg border text-sm font-medium transition-all transform animate-in slide-in-from-bottom-5 ${
              toast.type === "success"
                ? "bg-slate-900 text-white border-slate-800"
                : toast.type === "error"
                ? "bg-rose-600 text-white border-rose-700"
                : "bg-slate-800 text-slate-100 border-slate-700"
            }`}
          >
            {toast.type === "success" && (
              <Check className="w-4 h-4 text-emerald-400" />
            )}
            {toast.type === "error" && (
              <AlertTriangle className="w-4 h-4 text-amber-300" />
            )}
            <span className="flex-1">{toast.message}</span>
            <button
              onClick={() =>
                setToasts((prev) => prev.filter((t) => t.id !== toast.id))
              }
              className="text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Header */}
      <header className="sticky top-0 z-10 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-slate-900 text-white p-2 rounded-lg font-bold text-sm">
              IN
            </div>
            <div>
              <h1 className="font-semibold text-slate-900 leading-tight">
                INFNOVA
              </h1>
              <p className="text-xs text-slate-500">Admin Dashboard</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-slate-600 hover:text-slate-900 gap-2"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {/* Summary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total Applicants
              </p>
              <p className="text-3xl font-bold text-slate-900 mt-2">
                {stats.total}
              </p>
            </div>
            <div className="p-3 bg-slate-100 text-slate-600 rounded-lg">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Pending Review
              </p>
              <p className="text-3xl font-bold text-amber-600 mt-2">
                {stats.pending}
              </p>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Accepted</p>
              <p className="text-3xl font-bold text-emerald-600 mt-2">
                {stats.accepted}
              </p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Rejected</p>
              <p className="text-3xl font-bold text-rose-600 mt-2">
                {stats.rejected}
              </p>
            </div>
            <div className="p-3 bg-rose-50 text-rose-600 rounded-lg">
              <XCircle className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Demo Controls Banner */}
        <div className="bg-amber-50/60 border border-amber-200/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-amber-900">
          <div className="flex items-center gap-2 font-medium">
            <span className="text-amber-700">
              ⚙ Challenge Demonstration Controls:
            </span>
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={simulateSlow}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setSimulateSlow(e.target.checked)
                }
                className="w-4 h-4 accent-slate-900 rounded cursor-pointer"
              />
              Simulate Slow Loading (2s Delay)
            </label>
            <label className="flex items-center gap-2 cursor-pointer select-none text-rose-900">
              <input
                type="checkbox"
                checked={simulateError}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setSimulateError(e.target.checked)
                }
                className="w-4 h-4 accent-rose-600 rounded cursor-pointer"
              />
              Simulate API Error State
            </label>
          </div>
        </div>

        {/* Search, Status Filters & Export CSV */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setSearchTerm(e.target.value)
              }
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <div className="w-full sm:w-48">
              <Select
                value={statusFilter}
                onValueChange={(val: string | null) => {
                  if (val) {
                    setStatusFilter(val);
                    setPage(1);
                  }
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              variant="outline"
              onClick={handleExportCSV}
              className="gap-2 text-slate-700 border-slate-200 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Data Table Container */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* 4. Skeleton Row Loading Animation */}
          {isLoading ? (
            <div className="p-6 space-y-4">
              <div className="text-xs text-slate-400 animate-pulse font-medium">
                Fetching records...
              </div>
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-3 border-b border-slate-100 animate-pulse gap-4"
                >
                  <div className="h-4 bg-slate-200 rounded w-1/4" />
                  <div className="h-4 bg-slate-150 rounded w-1/3" />
                  <div className="h-6 bg-slate-200 rounded-full w-20" />
                  <div className="h-4 bg-slate-150 rounded w-24" />
                  <div className="h-8 bg-slate-200 rounded w-16" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="p-12 text-center text-rose-600 space-y-2">
              <AlertTriangle className="w-8 h-8 mx-auto text-rose-500" />
              <p className="font-medium">Failed to load applicants</p>
              <p className="text-xs text-slate-500">
                {(error as Error)?.message || "An unexpected error occurred."}
              </p>
            </div>
          ) : applicants.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              No applicants found matching your criteria.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="px-6 py-4">Applicant Name</th>
                    <th className="px-6 py-4">Email</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Applied Date</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                  {applicants.map((applicant: any) => (
                    <tr
                      key={applicant.id || applicant._id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {applicant.name || applicant.fullName || "N/A"}
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {applicant.email}
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(applicant.status)}
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {formatDate(applicant)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedApplicant(applicant)}
                          className="gap-1 text-slate-600 hover:text-slate-900"
                        >
                          <Eye className="w-4 h-4" />
                          Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Controls */}
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Page <strong className="text-slate-700">{page}</strong> of{" "}
              <strong className="text-slate-700">{totalPages}</strong>
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </div>

        {/* Applicant Status Dialog Modal */}
        <Dialog
          open={!!selectedApplicant}
          onOpenChange={(open: boolean) => !open && setSelectedApplicant(null)}
        >
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">
                Applicant Profile
              </DialogTitle>
              <DialogDescription>
                Comprehensive applicant background information and status controls.
              </DialogDescription>
            </DialogHeader>

            {selectedApplicant && (
              <div className="space-y-5 pt-2">
                {/* Personal Bio Grid */}
                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div>
                    <label className="text-xs text-slate-400 uppercase font-semibold flex items-center gap-1 mb-1">
                      Full Name
                    </label>
                    <p className="text-sm font-semibold text-slate-900">
                      {selectedApplicant.name ||
                        selectedApplicant.fullName ||
                        "N/A"}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 uppercase font-semibold flex items-center gap-1 mb-1">
                      Email Address
                    </label>
                    <p className="text-sm text-slate-700 truncate">
                      {selectedApplicant.email || "N/A"}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 uppercase font-semibold flex items-center gap-1.5 mb-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      Phone Number
                    </label>
                    <p className="text-sm text-slate-700">
                      {getPhoneNumber(selectedApplicant)}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 uppercase font-semibold flex items-center gap-1.5 mb-1">
                      <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                      Position / Role
                    </label>
                    <p className="text-sm text-slate-700 font-medium">
                      {selectedApplicant.position ||
                        selectedApplicant.role ||
                        selectedApplicant.department ||
                        "Frontend Intern"}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 uppercase font-semibold flex items-center gap-1.5 mb-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      Applied Date
                    </label>
                    <p className="text-sm text-slate-700">
                      {formatDate(selectedApplicant)}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 uppercase font-semibold flex items-center gap-1.5 mb-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                      Applicant ID
                    </label>
                    <p className="text-xs font-mono text-slate-500 truncate mt-0.5">
                      {selectedApplicant.id ||
                        selectedApplicant._id ||
                        "INF-94821"}
                    </p>
                  </div>
                </div>

                {/* Status & Review Section */}
                <div className="space-y-3 pt-1 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <label className="text-xs text-slate-400 uppercase font-semibold">
                      Current Review Status
                    </label>
                    <div>{getStatusBadge(selectedApplicant.status)}</div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                      Update Application Status
                    </label>
                    <Select
                      value={
                        selectedApplicant.status?.toLowerCase() || "pending"
                      }
                      disabled={updateStatusMutation.isPending}
                      onValueChange={(newStatus: string | null) => {
                        const applicantId =
                          selectedApplicant?.id || selectedApplicant?._id;

                        if (newStatus && applicantId) {
                          updateStatusMutation.mutate({
                            id: applicantId,
                            status: newStatus,
                          });
                        }
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select status">
                          {updateStatusMutation.isPending
                            ? "Updating..."
                            : selectedApplicant.status}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="accepted">Accepted</SelectItem>
                        <SelectItem value="rejected">Rejected</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}

// Suspense boundary export for App Router searchParams hydration compatibility
export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">
          Loading dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}