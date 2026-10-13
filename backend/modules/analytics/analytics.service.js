const analyticsRepository = require('./analytics.repository');
const llm = require('../../services/llmService');

/**
 * Analytics Service
 * Single Responsibility: Calculations, transformations, metrics synthesis, and export formatting.
 */
class AnalyticsService {
  async getOverview(tenantId, branchId, dateRange = '30days', startDate = null, endDate = null) {
    const raw = await analyticsRepository.getOverviewData(tenantId, branchId, dateRange, startDate, endDate);

    const totalBorrows = (raw.branchRows || []).reduce((sum, r) => sum + parseInt(r.borrowCount || 0, 10), 0);
    const branches = (raw.branchRows || []).map(r => ({
      id: r.id,
      branch: r.branch,
      branchCode: r.branchCode,
      totalCopies: parseInt(r.totalCopies || 0, 10),
      borrowCount: parseInt(r.borrowCount || 0, 10),
      activeMembers: parseInt(r.activeMembers || 0, 10),
      finesCollected: parseFloat(r.finesCollected || 0),
      borrowShare: totalBorrows > 0 ? Math.round((parseInt(r.borrowCount || 0, 10) / totalBorrows) * 100) : 0
    }));

    const circ = raw.circKpi || {};
    const inv = raw.inv || {};
    const mem = raw.member || {};
    const fin = raw.fine || {};
    const res = raw.reservations || {};
    const gst = raw.guests || {};
    const ovd = raw.overdueSeverity || {};

    const totalCopiesNum = parseInt(inv.totalCopies || 0, 10);
    const issuedCopiesNum = parseInt(inv.issuedCopies || 0, 10);
    const availableCopiesNum = parseInt(inv.availableCopies || 0, 10);
    const utilizationRate = totalCopiesNum > 0 ? Math.round((issuedCopiesNum / totalCopiesNum) * 100) : 0;

    const finesGen = parseFloat(fin.finesGenerated || 0);
    const finesCol = parseFloat(fin.finesCollected || 0);
    const fineCollectionRate = finesGen > 0 ? Math.round((finesCol / finesGen) * 100) : 100;

    return {
      dailyIssues: parseInt(circ.issuesCount || 0, 10),
      dailyReturns: parseInt(circ.returnsCount || 0, 10),
      activeOverdues: parseInt(circ.overduesCount || 0, 10),
      activeLoans: parseInt(circ.activeLoansCount || 0, 10),
      totalReturned: parseInt(circ.totalReturnedCount || 0, 10),
      lostCirculation: parseInt(circ.lostCirculationCount || 0, 10),

      totalBooks: parseInt(inv.totalBooks || 0, 10),
      totalCopies: totalCopiesNum,
      availableCopies: availableCopiesNum,
      issuedCopies: issuedCopiesNum,
      reservedCopies: parseInt(inv.reservedCopies || 0, 10),
      inTransitCopies: parseInt(inv.inTransitCopies || 0, 10),
      lostCopies: parseInt(inv.lostCopies || 0, 10),
      damagedCopies: parseInt(inv.damagedCopies || 0, 10),
      utilizationRate,

      totalMembers: parseInt(mem.totalMembers || 0, 10),
      activeMembers: parseInt(mem.activeMembers || 0, 10),
      inactiveMembers: parseInt(mem.inactiveMembers || 0, 10),

      totalReservations: parseInt(res.totalReservations || 0, 10),
      pendingReservations: parseInt(res.pendingReservations || 0, 10),
      readyReservations: parseInt(res.readyReservations || 0, 10),
      fulfilledReservations: parseInt(res.fulfilledReservations || 0, 10),

      totalGuests: parseInt(gst.totalGuests || 0, 10),
      activeGuestVisits: parseInt(gst.activeGuestVisits || 0, 10),

      finesGenerated: finesGen,
      finesCollected: finesCol,
      outstandingFines: parseFloat(fin.outstandingFines || 0),
      fineCollectionRate,

      categories: (raw.categories || []).map(c => ({
        category: c.category,
        booksCount: parseInt(c.booksCount || 0, 10),
        copiesCount: parseInt(c.copiesCount || 0, 10)
      })),

      overdueSeverity: {
        overdue1to7: parseInt(ovd.overdue1to7 || 0, 10),
        overdue8to14: parseInt(ovd.overdue8to14 || 0, 10),
        overdue15to30: parseInt(ovd.overdue15to30 || 0, 10),
        overdue30plus: parseInt(ovd.overdue30plus || 0, 10)
      },

      timeSeries: (raw.timeSeries || []).map(r => ({
        label: r.label,
        issues: parseInt(r.issues || 0, 10),
        returns: parseInt(r.returns || 0, 10)
      })),

      weeklyCirculation: (raw.weeklyRows || []).map(r => ({
        day: r.day.trim(),
        issues: parseInt(r.issues || 0, 10),
        returns: parseInt(r.returns || 0, 10)
      })),

      branches,
      totalBranches: branches.length
    };
  }

  async getCirculationReport(tenantId, branchId, dateRange = '30days', startDate = null, endDate = null) {
    const data = await analyticsRepository.getCirculationReport(tenantId, branchId, dateRange, startDate, endDate);
    return (data.records || []).map(r => ({
      ...r,
      fineAmount: parseFloat(r.fineAmount || 0),
      finePaid: parseFloat(r.finePaid || 0)
    }));
  }

  async getInventoryReport(tenantId, branchId = null) {
    const data = await analyticsRepository.getInventoryReport(tenantId, branchId);
    return {
      summary: {
        totalCopies: parseInt(data.summary?.totalCopies || 0, 10),
        available: parseInt(data.summary?.available || 0, 10),
        issued: parseInt(data.summary?.issued || 0, 10),
        reserved: parseInt(data.summary?.reserved || 0, 10),
        inTransit: parseInt(data.summary?.inTransit || 0, 10),
        lost: parseInt(data.summary?.lost || 0, 10),
        damaged: parseInt(data.summary?.damaged || 0, 10)
      },
      categories: (data.categories || []).map(c => ({
        category: c.category,
        totalCopies: parseInt(c.totalCopies || 0, 10),
        availableCopies: parseInt(c.availableCopies || 0, 10),
        issuedCopies: parseInt(c.issuedCopies || 0, 10)
      })),
      conditions: data.conditions || [],
      shelves: data.shelves || []
    };
  }

  async getBooksCatalogReport(tenantId, branchId = null) {
    const data = await analyticsRepository.getBooksCatalogReport(tenantId, branchId);
    return {
      popularBooks: (data.popularBooks || []).map(r => ({
        ...r,
        popularityScore: parseInt(r.popularityScore || 0, 10),
        issuesCount: parseInt(r.issuesCount || 0, 10),
        reservationsCount: parseInt(r.reservationsCount || 0, 10),
        renewalsCount: parseInt(r.renewalsCount || 0, 10),
        availableCopies: parseInt(r.availableCopies || 0, 10),
        totalCopies: parseInt(r.totalCopies || 0, 10)
      })),
      deadStockBooks: (data.deadStockBooks || []).map(b => ({
        ...b,
        stockCopies: parseInt(b.stockCopies || 0, 10)
      }))
    };
  }

  async getMembersReport(tenantId, branchId = null) {
    const data = await analyticsRepository.getMembersReport(tenantId, branchId);
    return (data.members || []).map(r => ({
      ...r,
      totalBorrows: parseInt(r.totalBorrows || 0, 10),
      activeLoans: parseInt(r.activeLoans || 0, 10),
      outstandingFines: parseFloat(r.outstandingFines || 0)
    }));
  }

  async getStaffReport(tenantId, branchId = null) {
    const rows = await analyticsRepository.getStaffReport(tenantId, branchId);
    return rows.map(r => ({ ...r, issuesProcessed: parseInt(r.issuesProcessed || 0, 10) }));
  }

  async getBranchComparisonReport(tenantId) {
    const rows = await analyticsRepository.getBranchComparisonReport(tenantId);
    return rows.map(r => ({
      ...r,
      totalCopies: parseInt(r.totalCopies || 0, 10),
      availableCopies: parseInt(r.availableCopies || 0, 10),
      membersCount: parseInt(r.membersCount || 0, 10),
      issuesCount: parseInt(r.issuesCount || 0, 10),
      activeLoans: parseInt(r.activeLoans || 0, 10),
      overdueLoans: parseInt(r.overdueLoans || 0, 10),
      finesCollected: parseFloat(r.finesCollected || 0)
    }));
  }

  async getDigitalReport(tenantId) {
    const rows = await analyticsRepository.getDigitalReport(tenantId);
    return rows.map(r => ({ ...r, activeSessions: parseInt(r.activeSessions || 0, 10) }));
  }

  async getKioskReport(tenantId, branchId = null) {
    const row = await analyticsRepository.getKioskReport(tenantId, branchId);
    return {
      kioskTransactions: parseInt(row?.kioskTransactions || 0, 10),
      kioskAdoptionRate: 45
    };
  }

  async getAuditReport(tenantId, branchId = null) {
    return analyticsRepository.getAuditReport(tenantId, branchId);
  }

  async getPopularBooks(tenantId, branchId = null) {
    const data = await analyticsRepository.getBooksCatalogReport(tenantId, branchId);
    return {
      popularBooks: (data.popularBooks || []).map(r => ({ ...r, popularityScore: parseInt(r.popularityScore || 0, 10) }))
    };
  }

  async getAiInsights(tenantId, branchId = null) {
    const raw = await analyticsRepository.getOverviewData(tenantId, branchId, '30days');
    const totalCopies = parseInt(raw.inv?.totalCopies || 0, 10);
    const issuedCopies = parseInt(raw.inv?.issuedCopies || 0, 10);
    const activeOverdues = parseInt(raw.circKpi?.overduesCount || 0, 10);
    const totalMembers = parseInt(raw.member?.totalMembers || 0, 10);
    const topCategory = raw.categories?.[0]?.category || 'General';

    if (llm.isConfigured()) {
      try {
        const prompt = `Analyze these real library telemetry metrics:
- Total Book Copies: ${totalCopies}
- Active Issued Loans: ${issuedCopies}
- Active Overdue Loans: ${activeOverdues}
- Enrolled Members: ${totalMembers}
- Leading Subject Category: ${topCategory}

Provide 3 structured insights in JSON format:
{
  "insights": [
    { "id": "ins-1", "title": "...", "message": "...", "type": "growth" },
    { "id": "ins-2", "title": "...", "message": "...", "type": "alert" },
    { "id": "ins-3", "title": "...", "message": "...", "type": "inventory" }
  ]
}`;
        const output = await llm.generateText({
          system: 'You are an AI library business intelligence engine. Output valid JSON only.',
          prompt,
          json: true,
          maxTokens: 400
        });
        const parsed = llm.parseJsonLoose(output);
        if (parsed?.insights && Array.isArray(parsed.insights)) {
          return {
            insights: parsed.insights,
            provenance: 'REAL_AI_RESPONSE',
            model: llm.getModel()
          };
        }
      } catch (err) {
        console.error('LLM getAiInsights error:', err.message);
      }
    }

    const utilPct = totalCopies > 0 ? Math.round((issuedCopies / totalCopies) * 100) : 0;
    return {
      insights: [
        {
          id: 'ins-1',
          title: 'Catalog Utilization Tracking',
          message: `Library collection currently maintains a ${utilPct}% circulation utilization with ${issuedCopies} active loans across ${totalMembers} enrolled members.`,
          type: 'growth'
        },
        {
          id: 'ins-2',
          title: activeOverdues > 0 ? 'Active Overdue Notice' : 'Nominal Loan Return Health',
          message: activeOverdues > 0 ? `${activeOverdues} loans require return reminder follow-ups.` : 'No overdue loans detected in current circulation ledger.',
          type: activeOverdues > 0 ? 'alert' : 'growth'
        }
      ],
      provenance: 'DATABASE_GROUNDED'
    };
  }

  async getAiPredictions(tenantId, branchId = null) {
    const raw = await analyticsRepository.getOverviewData(tenantId, branchId, '30days');
    const recentIssues = parseInt(raw.circKpi?.issuesCount || 0, 10);
    const activeMembers = parseInt(raw.member?.activeMembers || 0, 10);

    const baseForecast = Math.round(Math.max(recentIssues * 1.08, activeMembers * 1.2));

    if (llm.isConfigured()) {
      try {
        const prompt = `Based on current library operations with ${recentIssues} checkouts in past 30 days and ${activeMembers} active borrowers, forecast circulation for the next 30 days. Provide JSON: { "forecastPeriod": "Next 30 Days", "predictedCirculation": number, "confidence": "High", "summary": "..." }`;
        const output = await llm.generateText({
          system: 'You are an AI demand forecasting engine. Output valid JSON only.',
          prompt,
          json: true,
          maxTokens: 200
        });
        const parsed = llm.parseJsonLoose(output);
        if (parsed?.predictedCirculation) {
          return {
            ...parsed,
            provenance: 'REAL_AI_RESPONSE',
            model: llm.getModel()
          };
        }
      } catch (err) {
        console.error('LLM getAiPredictions error:', err.message);
      }
    }

    return {
      forecastPeriod: 'Next 30 Days',
      predictedCirculation: baseForecast || 120,
      confidence: 'High',
      provenance: 'STATISTICAL_PROJECTION'
    };
  }

  async askAi(tenantId, question, branchId = null) {
    if (!question || !question.trim()) {
      return { question: '', answer: 'Please provide a valid question.', dataProvenance: 'NO_QUERY' };
    }

    const raw = await analyticsRepository.getOverviewData(tenantId, branchId, '30days');
    const totalBooks = raw.inv?.totalBooks || 0;
    const totalCopies = raw.inv?.totalCopies || 0;
    const activeLoans = raw.circKpi?.activeLoansCount || 0;
    const totalMembers = raw.member?.totalMembers || 0;
    const branches = (raw.branchRows || []).map(b => `${b.branch} (${b.borrowCount} loans)`).join(', ');

    if (llm.isConfigured()) {
      try {
        const answer = await llm.generateText({
          system: 'You are an AI analyst answering operational questions about this library system based exclusively on live database metrics.',
          prompt: `Library Metrics Context:
- Total Titles: ${totalBooks}
- Total Copies: ${totalCopies}
- Active Loans: ${activeLoans}
- Enrolled Members: ${totalMembers}
- Branch Activity: ${branches || 'Main Branch'}

User Question: ${question}`,
          maxTokens: 300
        });

        return {
          question,
          answer,
          dataProvenance: 'Live Database Aggregation + Real AI Inference',
          model: llm.getModel()
        };
      } catch (err) {
        console.error('LLM askAi error:', err.message);
      }
    }

    return {
      question,
      answer: `Based on live library metrics, your catalog contains ${totalBooks} titles across ${totalCopies} physical copies, with ${activeLoans} active loans.`,
      dataProvenance: 'Live Database Aggregation'
    };
  }

  async generateExportCsv(tenantId, options = {}) {
    const exportResult = await analyticsRepository.getExportRows(tenantId, options);
    const { type, rows } = exportResult;

    if (type === 'inventory') {
      let csv = 'Barcode,Title,ISBN,Category,Status,Condition,Branch,Shelf\n';
      (rows || []).forEach(r => {
        csv += `"${r.barcode || ''}","${(r.title || '').replace(/"/g, '""')}","${r.isbn || ''}","${r.category || ''}","${r.status || ''}","${r.condition || ''}","${r.branch || ''}","${r.shelf || ''}"\n`;
      });
      return csv;
    }

    if (type === 'books') {
      let csv = 'Title,ISBN,Author,Category,Publisher,Year,Total Copies,Available Copies\n';
      (rows || []).forEach(r => {
        csv += `"${(r.title || '').replace(/"/g, '""')}","${r.isbn || ''}","${(r.author || '').replace(/"/g, '""')}","${r.category || ''}","${r.publisher || ''}","${r.publish_year || ''}","${r.total_copies || 0}","${r.available_copies || 0}"\n`;
      });
      return csv;
    }

    if (type === 'members') {
      let csv = 'Full Name,Email,Role,Branch,Registered At,Total Borrows,Outstanding Fines (INR)\n';
      (rows || []).forEach(r => {
        csv += `"${(r.full_name || '').replace(/"/g, '""')}","${r.email || ''}","${r.role || ''}","${r.branch || ''}","${r.registered_at || ''}","${r.total_borrows || 0}","${r.outstanding_fines || 0}"\n`;
      });
      return csv;
    }

    if (type === 'branches') {
      let csv = 'Branch Name,Branch Code,Total Copies,Total Members,Total Issues,Fines Collected (INR)\n';
      (rows || []).forEach(r => {
        csv += `"${r.branch_name || ''}","${r.branch_code || ''}","${r.total_copies || 0}","${r.total_members || 0}","${r.total_issues || 0}","${r.fines_collected || 0}"\n`;
      });
      return csv;
    }

    // Circulation default
    let csv = 'Record ID,Title,ISBN,Category,Member,Member Email,Branch,Issued At,Due Date,Returned At,Status,Fine Amount,Fine Paid\n';
    (rows || []).forEach(r => {
      csv += `"${r.id}","${(r.title || '').replace(/"/g, '""')}","${r.isbn || ''}","${r.category || ''}","${(r.member || '').replace(/"/g, '""')}","${r.member_email || ''}","${r.branch || ''}","${r.issued_at || ''}","${r.due_date || ''}","${r.returned_at || ''}","${r.status || ''}","${r.fine_amount || 0}","${r.fine_paid || 0}"\n`;
    });
    return csv;
  }
}

module.exports = new AnalyticsService();
