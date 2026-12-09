/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NModuleScope Public
 *
 * Script Name : NetSuite to Salesforce Data Sync Button
 * Purpose     : Add Salesforce Sync buttons on
 *               1. Invoice
 *               2. Customer Payment
 *               3. Credit Memo
 *               4. Deposit Application
 *               5. Journal Entry
 * Also help to Fix DSC_E-Invoice filename and Path
 */

define(['N/log', 'N/ui/message','N/file','N/ui/serverWidget', 'N/search', 'N/url'], ( log, message, file, serverWidget, search, url) => {
  
  const beforeLoad = (context) => {
    try {
      if (context.type !== context.UserEventType.VIEW) {
        return;
      }

      const form = context.form;
      const rec = context.newRecord;

      const recordType = rec.type;

      // Attach Client Script
      form.clientScriptModulePath = './rst_salesforce_sync_cscript_ckr.js';

      /**
       * ==========================================
       * INVOICE BUTTON
       * ==========================================
       */
      // Checking transaction form - Invoice
      if (recordType === "invoice") {
        // Checking field value of success Checkbox and response textbox via id
        const invoiceSynced = rec.getValue({
          fieldId: "custbody_rst_invoice_sync_with_sf",
        });

        const inv_responseMsg =
          rec.getValue({
            fieldId: "custbody_rst_invoice_status_salesforce",
          }) || "";

        // Condition to show button for First time time - Invoice
        if (!invoiceSynced && !inv_responseMsg) {
          form.addButton({
            id: "custpage_sync_invoice_sf",
            label: "Sync Invoice with Salesforce",
            functionName: "syncInvoiceWithSalesforce",
          });
        }

        // Condition to show button after error in Sync - Invoice
        else if (!invoiceSynced && inv_responseMsg) {
          form.addPageInitMessage({
            type: message.Type.WARNING,
            title: "Salesforce Integration",
            message: "<b>Invoice Data Syncronization with Salesforce Failed : </b><br>" + inv_responseMsg,
          });

          form.addButton({
            id: "custpage_retry_invoice_sf",
            label: "Retry Sync Invoice with Salesforce",
            functionName: "syncInvoiceWithSalesforce",
          });
        }
        // Condition to show button after Sucessfull Sync - Invoice
        else if (invoiceSynced && inv_responseMsg) {
          
          form.addButton({
            id: "custpage_resync_invoice_sf",
            label: "Re-Sync Invoice with Salesforce",
            functionName: "syncInvoiceWithSalesforce",
          });
        }

       

        /**
       * ==========================================
       * SalesForce API Response Status Confirmation - Invoice
       * ==========================================
       */
       
       if (context.request && context.request.parameters.sfsync === "true") {
         
        const responseMsg = rec.getValue({
           fieldId: "custbody_rst_invoice_status_salesforce",
         }) || '';

         form.addPageInitMessage({
           type: message.Type.CONFIRMATION,

           title: "<b>Salesforce Integration </b>",

           message: `<b> Data successfully Synchronized with Salesforce.<br> ${responseMsg} </b>` ,
         });
       } else if (context.request && context.request.parameters.sfsync === "disable") {
          form.addPageInitMessage({
           type: message.Type.ERROR,

           title: "<b>Salesforce Integration Disabled </b>",

           message: `<b>The Salesforce integration has been temporarily disabled by the administrator. </b>` ,
         });
       }; 
      }

      /**
       * ==========================================
       * CUSTOMER PAYMENT BUTTON
       * ==========================================
       */
      // Checking transaction form - CustomerPayment
      else if (recordType === "customerpayment") {
        // Checking field value of success Checkbox and response textbox via id
        const paymentSynced = rec.getValue({
          fieldId: "custbody_rst_payment_synced_with_sf",
        });
        const payment_responseMsg =
          rec.getValue({
            fieldId: "custbody_rst_payment_sync_status_sf",
          }) || "";

        

        
        // Condition to show button for First time time - Payment
        if (!paymentSynced && !payment_responseMsg) {
          form.addButton({
            id: "custpage_sync_payment_sf",
            label: "Sync Payment with Salesforce",
            functionName: "syncPaymentWithSalesforce",
          });
        }

        // Condition to show button after error in Sync - Payment
        else if (!paymentSynced && payment_responseMsg ) {
          form.addPageInitMessage({
            type: message.Type.WARNING,
            title: "Salesforce Integration",
            message: "<b> Payment Data Syncronization with Salesforce Failed : </b><br>" + payment_responseMsg,
          });

          form.addButton({
            id: "custpage_retry_payment_sf",
            label: "Retry Sync Payment with Salesforce",
            functionName: "syncPaymentWithSalesforce",
          });

          
        }

         // Condition to show button after Sucessfull Sync - Payment
        else if (paymentSynced && payment_responseMsg) {
          
          form.addButton({
            id: "custpage_resync_payment_sf",
            label: "Re-Sync Payment with Salesforce",
            functionName: "syncPaymentWithSalesforce",
          });

          
        }


        /**
       * ==========================================
       * SalesForce API Response Status Confirmation - Payment
       * ==========================================
       */
       
       if (context.request && context.request.parameters.sfsync === "success") {
         
         form.addPageInitMessage({
           type: message.Type.CONFIRMATION,

           title: "<b>Salesforce Integration </b>",

           message: `<b>Payment Synchronization Completed Successfully.</b><br>
                     ${payment_responseMsg}` ,
         });
       } else if (context.request && context.request.parameters.sfsync === "failed") {

        

          form.addPageInitMessage({
           type: message.Type.WARNING,

           title: "<b> Salesforce Integration </b>",

           message: `<b> Payment Synchronization Failed.</b><br>
                 Please review Salesforce response details. <br> ${payment_responseMsg}` ,
                 
         });
       } 
       else if (context.request && context.request.parameters.sfsync === "disable") {
          form.addPageInitMessage({
           type: message.Type.ERROR,

           title: "<b>Salesforce Integration Disabled </b>",

           message: `<b>The Salesforce integration has been temporarily disabled by the administrator. </b>` ,
         });
       }; 
      } 
      
         /**
       * ==========================================
       * Credit Memo BUTTON
       * ==========================================
       */
      
      else if (recordType === "creditmemo") {
      
      
        // Checking field value of success Checkbox and response textbox via id
        const creditmemoSynced = rec.getValue({
          fieldId: "custbody_rst_creditmemo_sync_with_sf",
        });

        const creditmemo_responseMsg =
          rec.getValue({
            fieldId: "custbody_rst_creditmemo_sync_status_sf",
          }) || "";

        // Condition to show button for First time time - Credit Memo
        if (!creditmemoSynced && !creditmemo_responseMsg) {
          form.addButton({
            id: "custpage_sync_creditmemo_sf",
            label: "Sync Credit Memo with Salesforce",
            functionName: "syncCreditMemoWithSalesforce",
          });
        }

        // Condition to show button after error in Sync - Credit Memo
        else if (!creditmemoSynced && creditmemo_responseMsg) {
          form.addPageInitMessage({
            type: message.Type.WARNING,
            title: "Salesforce Integration",
            message: "<b>Credit Memo Data Syncronization with Salesforce Failed : </b><br>" + creditmemo_responseMsg,
          });

          form.addButton({
            id: "custpage_retry_credit_memo_sf",
            label: "Retry Sync Credit Memo with Salesforce",
            functionName: "syncCreditMemoWithSalesforce",
          });
        }
         // Condition to show button after Sucessfull Sync - Credit Memo
        else if (creditmemoSynced && creditmemo_responseMsg) {
          
          form.addButton({
            id: "custpage_retry_credit_memo_sf",
            label: "Re-Sync Credit with Salesforce",
            functionName: "syncCreditMemoWithSalesforce",
          });
        }

       

        /**
       * ==========================================
       * SalesForce API Response Status Confirmation - Credit Memo
       * ==========================================
       */
       
       if (context.request && context.request.parameters.sfsync === "true") {
         
        const responseMsg = rec.getValue({
           fieldId: "custbody_rst_creditmemo_sync_status_sf",
         }) || '';

         form.addPageInitMessage({
           type: message.Type.CONFIRMATION,

           title: "<b>Salesforce Integration </b>",

           message: `<b> Data successfully Synchronized with Salesforce.<br> ${responseMsg} </b>` ,
         });
       } else if (context.request && context.request.parameters.sfsync === "disable") {
          form.addPageInitMessage({
           type: message.Type.ERROR,

           title: "<b>Salesforce Integration Disabled </b>",

           message: `<b>The Salesforce integration has been temporarily disabled by the administrator. </b>` ,
         });
       }; 
      
        

      } 
      /**
       * ==========================================
       * Deposit Application BUTTON
       * ==========================================
       */
      
      
      else if (recordType === "depositapplication") {


        const depositSynced = rec.getValue({
          fieldId: "custbody_rst_deposit_sync_with_sf",
        });

        const depositResponse =
          rec.getValue({
            fieldId: "custbody_rst_deposit_sync_status_sf",
          }) || "";

          
        // Condition to show button for First time time - Deposit Application

          if (!depositSynced && !depositResponse) {
            form.addButton({
              id: "custpage_sync_deposit_sf",
              label: "Sync Deposit Application with Salesforce",
              functionName: "syncDepositAppWithSalesforce",
            });

          } 
          // Condition to show button after error in Sync - Deposit Application
          else if (!depositSynced && depositResponse) {
            form.addPageInitMessage({
              type: message.Type.WARNING,
              title: "Salesforce Integration",
              message: "<b> Payment Data Syncronization with Salesforce Failed : </b><br>" + depositResponse,
            });
            form.addButton({
              id: "custpage_retry_deposit_sf",
              label: "Retry Deposit Application Sync with Salesforce",
              functionName: "syncDepositAppWithSalesforce",
            });
          }

           // Condition to show button after Sucessfull Sync - Deposit Application
        else if (depositSynced && depositResponse) {
          
          form.addButton({
            id: "custpage_retry_deposit_sf",
            label: " Re-Sync Desposit Application with Salesforce",
            functionName: "syncDepositAppWithSalesforce",
          });
        };

                 /**
       * ==========================================
       * SalesForce API Response Status Confirmation - Deposit Application
       * ==========================================
       */
       
      
       if (context.request && context.request.parameters.sfsync === "success") {
         

         form.addPageInitMessage({
           type: message.Type.CONFIRMATION,

           title: "<b>Salesforce Integration </b>",

           message: `<b> Deposit Application Synchronized with Salesforce.<br> ${depositResponse} </b>` ,
         });
       } else if (context.request && context.request.parameters.sfsync === "failed") {


          form.addPageInitMessage({
           type: message.Type.WARNING,

           title: "<b>Salesforce Integration  </b>",

           message: `<b> Deposit Application Synchronization Partially Completed.</b><br>
                   Please review Salesforce response details.<br> ${depositResponse}`  ,
         });
       }
       else if (context.request && context.request.parameters.sfsync === "disable") {
          form.addPageInitMessage({
           type: message.Type.ERROR,

           title: "<b>Salesforce Integration Disabled </b>",

           message: `<b>The Salesforce integration has been temporarily disabled by the administrator. </b>` ,
         });
       }; 
        
          
      } 
      /**
       * ==========================================
       * Journal Entry BUTTON
       * ==========================================
       */
      else if (recordType === "journalentry") {


        const journalSynced = rec.getValue({
          fieldId: "custbody_rst_journal_sync_with_sf",
        });

        const journalResponse =
          rec.getValue({
            fieldId: "custbody_rst_journal_sync_status_sf",
          }) || "";

     
          // Condition to show button for First time time

          if (!journalSynced && !journalResponse) {
            form.addButton({
              id: "custpage_sync_journal_sf",
              label: "Sync Journal Entry with Salesforce",
              functionName: "syncJournalEntryWithSalesforce",
            });
            // Condition to show button after error in Sync
          } else if (!journalSynced && journalResponse ) {
            form.addPageInitMessage({
              type: message.Type.WARNING,
              title: "Salesforce Integration",
              message:
                "<b>Journal Entry Syncronization with Salesforce Failed :</b><br>" +
                journalResponse,
            });
            form.addButton({
              id: "custpage_sync_journal_sf",
              label: "Retry Journal Entry Sync with Salesforce",
              functionName: "syncJournalEntryWithSalesforce",
            });
          }
         
           // Condition to show button after Sucessfull Sync - Journal Entry
        else if (journalSynced && journalResponse) {
          
          form.addButton({
            id: "custpage_sync_journal_sf",
            label: "Re-Sync Journal Entry with Salesforce",
            functionName: "syncJournalEntryWithSalesforce",
          });
        };

                 /**
       * ==========================================
       * SalesForce API Response Status Confirmation - Journal Entry
       * ==========================================
       */
       
       if (context.request && context.request.parameters.sfsync === "success") {
         
        
         form.addPageInitMessage({
           type: message.Type.CONFIRMATION,

           title: "<b>Salesforce Integration </b>",

           message: `<b>  Journal Entry Synchronization Completed Successfully.</b><br>
                      ${journalResponse} ` ,
         });
       } 
       
       else if (context.request && context.request.parameters.sfsync === "failed") {

        

          form.addPageInitMessage({
           type: message.Type.WARNING,

           title: "<b> Salesforce Integration </b>",

           message: `<b> Journal Entry Synchronization Failed.</b><br>
                 Please review Salesforce response details. <br> ${journalResponse}` ,
         });
       } 
       
       else if (context.request && context.request.parameters.sfsync === "disable") {
          form.addPageInitMessage({
           type: message.Type.ERROR,

           title: "<b>Salesforce Integration Disabled </b>",

           message: `<b>The Salesforce integration has been temporarily disabled by the administrator. </b>` ,
         });
       }; 
        
          
      }

      

    } catch (e) {
      /**
       * ==========================================
       * Salesforce Button Error 
       * ==========================================
       */
      log.error({
        title: "Button Creation Error",
        details: e,
      });



    }
  };

  const DSC_EINV_FOLDER = 6851;  //  SB = 6250 Replace with actual Folder ID
  const LR_COPY_FOLDER  = 7352;   // SB =  6251 

  const afterSubmit = (context) => {

    
    const rec = context.newRecord;
    const recordType = rec.type;
    if (recordType !== "invoice") {
                return;
      };

            try {

              

            // Process Edit only
            if (context.type !== context.UserEventType.EDIT) {
              return;
            }

            const invoiceRec = context.newRecord;

            
            // Invoice Number
            const tranNumber = (invoiceRec
              .getValue({
                fieldId: "tranid",
              }) || ''
            ).replace(/[<>:"/\\|?*]/g, "_");

            const invOldFileId = context.oldRecord
              ? context.oldRecord.getValue({
                  fieldId: "custbody_rst_e_invoice_with_dsc_sf",
                })
              : null;

            const lrOldFileId = context.oldRecord
              ? context.oldRecord.getValue({
                  fieldId: "custbody_rst_lr_copy_pdf_sf",
                })
              : null;

             processEInvoicePdf(invoiceRec, tranNumber,invOldFileId);

             processLRcopyPdf(invoiceRec, tranNumber,lrOldFileId);


        } catch (e) {

            log.error({
                title: 'E-Invoice DSC File Processing Error',
                details: e
            });

        }

        };


        function processEInvoicePdf(invoiceRec, invoiceNumber, invOldFileId) {
          
          const fileId = invoiceRec.getValue({
            fieldId: "custbody_rst_e_invoice_with_dsc_sf",
          });

          if (!fileId || invOldFileId == fileId) {
            log.audit({
              title: "No File Found",
              details: "Digital Signature PDF not attached.",
            });

            return;
          }

          const pdfFile = file.load({
            id: fileId,
          });
          const filename = `INV_${invoiceNumber}_dsc.pdf`;

          if (
            pdfFile.name === filename &&
            Number(pdfFile.folder) === DSC_EINV_FOLDER
          ) {
            log.audit({
              title: "Already Processed",
              details: pdfFile.id,
            });
            return;
          }

          pdfFile.name = filename;
          pdfFile.folder = DSC_EINV_FOLDER;

          const newFileId = pdfFile.save();

          log.audit({
            title: "DSC_FILE_PROCESSED",
            details: newFileId,
          });
        }

    function processLRcopyPdf(invoiceRec, invoiceNumber,lrOldFileId) {

        const fileId = invoiceRec.getValue({
            fieldId: "custbody_rst_lr_copy_pdf_sf",
        });

        if (!fileId || lrOldFileId == fileId) {
          log.audit({
                    title: 'No File Found',
                    details: 'LR (Transporter Document) PDF not attached.'
                });
            return;
        }

        const pdfFile = file.load({
            id: fileId
        });
           
        const filename = `INV_${invoiceNumber}_LR_copy.pdf`;

        if (
            pdfFile.name === filename &&
            Number(pdfFile.folder) === LR_COPY_FOLDER
          ) {
            log.audit({
              title: "Already Processed",
              details: pdfFile.id,
            });
            return;
          } 

        pdfFile.name = filename;
        pdfFile.folder = LR_COPY_FOLDER;

        const newFileId = pdfFile.save();

        log.audit({
            title: 'LR_FILE_PROCESSED',
            details: newFileId
        });
    }

  return {
    beforeLoad: beforeLoad,
    afterSubmit: afterSubmit,
  };
});
