/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope Public
 */
/**
 * Fuction to call Suitelet
 *               1. Invoice
 *               2. Customer Payment
 *               3. Credit Memo
 *               4. Deposit Application
 *               5. Journal Entry
 */
define(["N/currentRecord", "N/ui/dialog", "N/url", "N/log"], 

  /**
 * @param{currentRecord} currentRecord
 * @param{dialog} dialog
 * @param{url} url
 */
(currentRecord, dialog, url, log) => {
  const pageInit = () => {
    /**
     * ======================================
     * Proxy ClientScript Bypass for custom function
     * ======================================
     */
  };
  /**
   * ======================================
   * INVOICE API Trigger
   * ======================================
   */

  const syncInvoiceWithSalesforce = () => {
    try {
      const rec = currentRecord.get();

      const invoiceId = rec.id;

      if (!invoiceId) {
        dialog.alert({
          title: "Salesforce Integration",
          message: "Unable to identify the Invoice record.",
        });

        return;
      }

      dialog
        .confirm({
          title: "Salesforce Integration",
          message: "Do you want to synchronize this Invoice with Salesforce?",
        })

        .then((result) => {
          if (!result) {
            return;
          }

          const suiteletUrl = url.resolveScript({
            scriptId: "customscript_rst_ns_sf_api_execution_ckr",

            deploymentId: "customdeploy_rst_sf_sync_sl",

            params: {
              mode: "invoice",
              
              transactionid: invoiceId,


            },
          });

          window.location.href = suiteletUrl;
         /** 
              dialog.alert({
                title: "Invocie Suitelet URL",
                message: suiteletUrl,
              });
          */ 
        })

        .catch((e) => {
          log.error("Invoice Sync URL Error", e);

          dialog.alert({
            title: "Salesforce API Trigger Error",
            message:"Unable to find Salesforce Invoice Synchronization Suitelet(URL)" + e,
          });

        });
    } catch (e) {
      log.error("Invoice Sync Exception Error", e);

      dialog.alert({
        title: "Salesforce Integration Error",
        message:
          "Unable to Trigger Salesforce Invoice synchronization Suitelet" + e,
      });

    }
  };


  /**
   * ======================================
   * PAYMENT API Trigger
   * ======================================
   */

  const syncPaymentWithSalesforce = () => {
    try {
      const rec = currentRecord.get();

      const paymentId = rec.id;

      if (!paymentId) {
        dialog.alert({
          title: "Salesforce Integration",
          message: "Unable to identify the Payment record.",
        });

        return;
      }

      dialog
        .confirm({
          title: "Salesforce Integration",

          message:
            "Do you want to synchronize this Payment Receipt with Salesforce?",
        })

        .then((result) => {
          if (!result) {
            return;
          }

          const suiteletUrl = url.resolveScript({
            scriptId: "customscript_rst_ns_sf_api_execution_ckr",

            deploymentId: "customdeploy_rst_sf_sync_sl",

            params: {
              mode: "payment",

              transactionid: paymentId,
            },
          });

          window.location.href = suiteletUrl;
            /** 
              dialog.alert({
              title: "Payment Suitelet URL",
              message: suiteletUrl,
            });
    
          */
        })

        .catch((e) => {
          log.error("Payment Sync URL Error", e);

          dialog.alert({
            title: "Salesforce API Trigger Error",
            message: "Unable to find Salesforce Payment Synchronization Suitelet(URL)" + e,
          });

        });
    } catch (e) {
      log.error("Payment Sync Exception Error", e);

      dialog.alert({
        title: "Salesforce Integration Error",
        message:
          "Unable to Trigger Salesforce Payment synchronization Suitelet" + e,
      });

    }
  };

  /**
   * ======================================
   * Credit Memo API Trigger
   * ======================================
   */

  const syncCreditMemoWithSalesforce = () => {
    try {
      const rec = currentRecord.get();

      const creditmemoId = rec.id;

      if (!creditmemoId) {
        dialog.alert({
          title: "Salesforce Integration",
          message: "Unable to identify the Credit Memo record.",
        });

        return;
      }

      dialog
        .confirm({
          title: "Salesforce Integration",
          message: "Do you want to synchronize this Credit Memo with Salesforce?",
        })

        .then((result) => {
          if (!result) {
            return;
          }

          const suiteletUrl = url.resolveScript({
            scriptId: "customscript_rst_ns_sf_api_execution_ckr",

            deploymentId: "customdeploy_rst_sf_sync_sl",

            params: {
              mode: "creditmemo",

              transactionid: creditmemoId,
            },
          });

          window.location.href = suiteletUrl;
          /**
              dialog.alert({
                title: "Credit Memo Suitelet URL",
                message: suiteletUrl,
              });
             */
        })

        .catch((e) => {
          log.error("Credit Memo Sync URL Error", e);

          dialog.alert({
            title: "Salesforce API Trigger Error",
            message:"Unable to find Salesforce Credit Memo Synchronization Suitelet(URL)" + e,
          });

        });
    } catch (e) {
      log.error("Invoice Sync Exception Error", e);

      dialog.alert({
        title: "Salesforce Integration Error",
        message:
          "Unable to Trigger Salesforce Invoice synchronization Suitelet" + e,
      });

    }
  };

  /**
   * ======================================
   * Deposit Application API Trigger
   * ======================================
   */

  const syncDepositAppWithSalesforce = () => {
    try{

      const rec = currentRecord.get();

      const depAppId = rec.id;
      
      if (!depAppId) {
        dialog.alert({
          title: "Salesforce Integration",
          message: "Unable to identify the Deposit Application record.",
        });

        return;
      }
      
           
      dialog
        .confirm({
          title: "Salesforce Integration",
          message:
            "Do you want to synchronize this Deposit Application with Salesforce?",
        })

        .then((result) => {
          if (!result) {
            return;
          }
          const suiteletUrl = url.resolveScript({
            scriptId: "customscript_rst_ns_sf_api_execution_ckr",

            deploymentId: "customdeploy_rst_sf_sync_sl",

            params: {
              mode: "depositapplication",

              transactionid: depAppId,

            },
          });
          window.location.href = suiteletUrl;
            /**
          dialog.alert({
            title: "Deposit Application Suitelet URL",
            message: suiteletUrl,
          });
          */
    
        })
        .catch((e) => {
          log.error("Deposit Application Sync URL Error", e);

          dialog.alert({
            title: "Salesforce API Trigger Error",
            message: "Unable to find Salesforce Deposit Application Synchronization Suitelet(URL)" + e,
          });

        });


    } catch (e){

      log.error("Deposit Application Sync Exception Error", e);

      dialog.alert({
        title: "Salesforce Integration Error",
        message:
          "Unable to Trigger Salesforce Deposit Application synchronization Suitelet" + e,
      });

    }

  };

  /**
   * ======================================
   * Journal Entry API Trigger
   * ======================================
   */

  const syncJournalEntryWithSalesforce = () => {
    try{

      const rec = currentRecord.get();

      const journalId = rec.id;
      
      if (!journalId) {
        dialog.alert({
          title: "Salesforce Integration",
          message: "Unable to identify the Journal Entry record.",
        });

        return;
      }
      
           
      dialog
        .confirm({
          title: "Salesforce Integration",
          message:
            "Do you want to synchronize this Journal Entry with Salesforce?",
        })

        .then((result) => {
          if (!result) {
            return;
          }
          const suiteletUrl = url.resolveScript({
            scriptId: "customscript_rst_ns_sf_api_execution_ckr",

            deploymentId: "customdeploy_rst_sf_sync_sl",

            params: {
              mode: "journalentry",

              transactionid: journalId,

            },
          });
          window.location.href = suiteletUrl;
          
          /**
          dialog.alert({
            title: "Deposit Application Suitelet URL",
            message: suiteletUrl,
          });
          */
    
        })
        .catch((e) => {
          log.error("Journal Entry Sync URL Error", e);

          dialog.alert({
            title: "Salesforce API Trigger Error",
            message: "Unable to find Salesforce Journal Entry Synchronization Suitelet(Backend Path)" + e,
          });

        });


    } catch (e){

      log.error("Journal Entry Sync Exception Error", e);

      dialog.alert({
        title: "Salesforce Integration Error",
        message: "Unable to Trigger Salesforce Journal Entry synchronization Suitelet" + e,
      });

    }

  };

  /**
   * ======================================
   * RECEIPT -> Sync all Applied Invoices
   * ======================================
   */

  const syncReceiptInvoicesWithSalesforce = () => {
    try {
      const rec = currentRecord.get();
      const paymentId = rec.id;

      if (!paymentId) {
        dialog.alert({
          title: "Salesforce Integration",
          message: "Unable to identify the Receipt record.",
        });
        return;
      }

      dialog
        .confirm({
          title: "Salesforce Integration",
          message:
            "Do you want to synchronize ALL invoices applied on this Receipt with Salesforce?",
        })
        .then((result) => {
          if (!result) {
            return;
          }

          const suiteletUrl = url.resolveScript({
            scriptId: "customscript_rst_ns_sf_api_execution_ckr",
            deploymentId: "customdeploy_rst_sf_sync_sl",
            params: {
              mode: "receiptinvoices",
              transactionid: paymentId,
            },
          });

          window.location.href = suiteletUrl;
        })
        .catch((e) => {
          log.error("Receipt Invoice Sync URL Error", e);
          dialog.alert({
            title: "Salesforce API Trigger Error",
            message: "Unable to find Salesforce Invoice Synchronization Suitelet(URL)" + e,
          });
        });
    } catch (e) {
      log.error("Receipt Invoice Sync Exception Error", e);
      dialog.alert({
        title: "Salesforce Integration Error",
        message: "Unable to Trigger Salesforce Invoice synchronization Suitelet" + e,
      });
    }
  };

  return {

    pageInit,

    syncReceiptInvoicesWithSalesforce,

    syncInvoiceWithSalesforce,

    syncPaymentWithSalesforce,

    syncCreditMemoWithSalesforce,

    syncDepositAppWithSalesforce,

    syncJournalEntryWithSalesforce,
    
  };
});