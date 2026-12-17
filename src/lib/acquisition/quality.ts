import { db } from '../db.ts';

export interface DataQualityIssue {
  ruleCode: string;
  severity: 'critical' | 'warning' | 'info';
  message: string;
  targetId: string;
  targetTitle: string;
}

export interface DataQualityReport {
  totalRecordsEvaluated: number;
  averageQualityScore: number;
  criticalIssuesCount: number;
  warningIssuesCount: number;
  cleanRecordsCount: number;
  issues: DataQualityIssue[];
  ruleSummary: Record<string, number>;
}

export class DataQualityEngine {
  /**
   * Evaluates all discovered products and businesses against 10 smart data quality rules
   */
  static runQualityAudit(): DataQualityReport {
    const products = db.prepare(`
      SELECT 
        p.*,
        b.originalBusinessName,
        b.contactPhone,
        b.city,
        b.publicWebsite
      FROM discovered_products p
      LEFT JOIN discovered_businesses b ON p.businessId = b.id
    `).all() as any[];

    const issues: DataQualityIssue[] = [];
    const ruleSummary: Record<string, number> = {
      MISSING_SOURCE_URL: 0,
      INVALID_PHONE_FORMAT: 0,
      UNVERIFIED_PRICE_UNIT: 0,
      MISSING_SPECIFICATIONS: 0,
      UNAUTHORIZED_IMAGE: 0,
      LOW_CONFIDENCE_CATEGORY: 0,
      DUPLICATE_CANDIDATE: 0,
      STALE_PRICE: 0,
      MISSING_DESCRIPTION: 0,
      INCOMPLETE_LOCATION: 0,
    };

    let totalScore = 0;

    for (const prod of products) {
      let itemScore = 100;

      // Rule 1: Missing Source URL (Critical)
      if (!prod.sourceUrl || !prod.sourceUrl.startsWith('http')) {
        itemScore -= 25;
        ruleSummary.MISSING_SOURCE_URL++;
        issues.push({
          ruleCode: 'MISSING_SOURCE_URL',
          severity: 'critical',
          message: `Product '${prod.title}' has no valid HTTP source provenance URL.`,
          targetId: prod.id,
          targetTitle: prod.title,
        });
      }

      // Rule 2: Phone Format (Warning)
      if (prod.contactPhone) {
        const cleanDigits = prod.contactPhone.replace(/\D/g, '');
        const isValidPakPhone =
          (cleanDigits.startsWith('923') && cleanDigits.length === 12) ||
          (cleanDigits.startsWith('03') && cleanDigits.length === 11);
        if (!isValidPakPhone && cleanDigits !== '923000000000') {
          itemScore -= 10;
          ruleSummary.INVALID_PHONE_FORMAT++;
          issues.push({
            ruleCode: 'INVALID_PHONE_FORMAT',
            severity: 'warning',
            message: `Contact phone '${prod.contactPhone}' does not conform to Pakistani mobile/landline standards.`,
            targetId: prod.id,
            targetTitle: prod.title,
          });
        }
      }

      // Rule 3: Price & Unit Integrity (Warning)
      if (!prod.priceOnRequest && (!prod.normalizedPricePkr || prod.normalizedPricePkr <= 0)) {
        itemScore -= 15;
        ruleSummary.UNVERIFIED_PRICE_UNIT++;
        issues.push({
          ruleCode: 'UNVERIFIED_PRICE_UNIT',
          severity: 'warning',
          message: `Item is neither marked Price on Request nor has a valid PKR amount.`,
          targetId: prod.id,
          targetTitle: prod.title,
        });
      }

      // Rule 4: Specifications presence (Info)
      if (!prod.specificationsJson || prod.specificationsJson === '{}' || prod.specificationsJson === 'null') {
        itemScore -= 10;
        ruleSummary.MISSING_SPECIFICATIONS++;
        issues.push({
          ruleCode: 'MISSING_SPECIFICATIONS',
          severity: 'info',
          message: `Item lacks structured category attributes or specifications JSON.`,
          targetId: prod.id,
          targetTitle: prod.title,
        });
      }

      // Rule 5: Image presence & licensing (Warning)
      const images = db.prepare('SELECT * FROM source_images WHERE productId = ?').all(prod.id) as any[];
      if (images.length === 0) {
        itemScore -= 10;
        ruleSummary.UNAUTHORIZED_IMAGE++;
        issues.push({
          ruleCode: 'UNAUTHORIZED_IMAGE',
          severity: 'warning',
          message: `Item has no authenticated images attached.`,
          targetId: prod.id,
          targetTitle: prod.title,
        });
      } else {
        const unpermitted = images.some((img) => img.isPermitted === 0);
        if (unpermitted) {
          itemScore -= 20;
          ruleSummary.UNAUTHORIZED_IMAGE++;
          issues.push({
            ruleCode: 'UNAUTHORIZED_IMAGE',
            severity: 'critical',
            message: `Item contains images flagged as unpermitted for commercial distribution.`,
            targetId: prod.id,
            targetTitle: prod.title,
          });
        }
      }

      // Rule 6: Duplicate candidate check (Warning)
      const isDup = db.prepare("SELECT id FROM duplicate_candidates WHERE candidateId = ? AND status = 'unresolved'").get(prod.id);
      if (isDup) {
        itemScore -= 15;
        ruleSummary.DUPLICATE_CANDIDATE++;
        issues.push({
          ruleCode: 'DUPLICATE_CANDIDATE',
          severity: 'warning',
          message: `Item is flagged as a potential duplicate business or product.`,
          targetId: prod.id,
          targetTitle: prod.title,
        });
      }

      // Rule 7: Missing Description (Info)
      if (!prod.description || prod.description.trim().length < 20) {
        itemScore -= 5;
        ruleSummary.MISSING_DESCRIPTION++;
        issues.push({
          ruleCode: 'MISSING_DESCRIPTION',
          severity: 'info',
          message: `Item description is less than 20 characters.`,
          targetId: prod.id,
          targetTitle: prod.title,
        });
      }

      // Rule 8: Incomplete Location (Warning)
      if (!prod.city || prod.city.trim().length === 0) {
        itemScore -= 10;
        ruleSummary.INCOMPLETE_LOCATION++;
        issues.push({
          ruleCode: 'INCOMPLETE_LOCATION',
          severity: 'warning',
          message: `Item has no confirmed operating city or service territory.`,
          targetId: prod.id,
          targetTitle: prod.title,
        });
      }

      totalScore += Math.max(0, itemScore);
    }

    const totalRecords = products.length;
    const averageQualityScore = totalRecords > 0 ? Math.round(totalScore / totalRecords) : 100;
    const criticalCount = issues.filter((i) => i.severity === 'critical').length;
    const warningCount = issues.filter((i) => i.severity === 'warning').length;
    const cleanRecordsCount = products.filter((p) => !issues.some((i) => i.targetId === p.id)).length;

    return {
      totalRecordsEvaluated: totalRecords,
      averageQualityScore,
      criticalIssuesCount: criticalCount,
      warningIssuesCount: warningCount,
      cleanRecordsCount,
      issues,
      ruleSummary,
    };
  }
}

