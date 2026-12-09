/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 *  // Salesforce Backend Script for Salesforce Integration Handling
 */
define(['N/search','N/render', 'N/error', 'N/file', 'N/https', 'N/log', 'N/record', 'N/runtime', 'N/redirect'],


  (search, render, error, file, https, log, record, runtime, redirect) => {
    /**
     * ==========================================
     * INITIAL PARAMETER VALIDATION
     * ==========================================
     */

    function validateParameters(mode, transactionId) {
      if (!mode) {
        throw error.create({
          name: "MODE_MISSING",
          message: "Mode Missing",
        });
      }
      if (!transactionId) {
        throw error.create({
          name: "TRANSACTION_MISSING",
          message: "Transaction ID Missing",
        });
      }
    }

    /**
     * ==========================================
     * LOAD API CONFIGURATION
     * ==========================================
     */

    function getIntegrationConfig() {
      const scriptObj = runtime.getCurrentScript();

      return {
        clientId: scriptObj.getParameter({
          name: "custscript_sf_client_id",
        }),
        clientSecret: scriptObj.getParameter({
          name: "custscript_sf_client_secret",
        }),
        tokenUrl: scriptObj.getParameter({
          name: "custscript_sf_oauth_token_url",
        }),
        invoiceApi: scriptObj.getParameter({
          name: "custscript_sf_invoice_api_url",
        }),
        paymentApi: scriptObj.getParameter({
          name: "custscript_sf_payment_api_url",
        }),
        creditmemoApi: scriptObj.getParameter({
          name: "custscript_sf_credit_memo_api_url",
        }),
        integrationEnabled: scriptObj.getParameter({
          name: "custscript_enable_sf_integration",
        }),
         
      };
    }

    /**
     * ==========================================
     * VALIDATE Salesforce INTEGRATION ENABLED
     * ==========================================
     */
        function validateIntegrationEnabled(integrationEnabled) {
          
          if (integrationEnabled !== true ) {
            
            log.error({
              title: "SALESFORCE_INTEGRATION_DISABLED",

              details : "Salesforce Integration is disabled. Please contact your administrator.",
            });
            return false;
          };
          return true;
        }

    /**
     * ==========================================
     * LOADING TRANSACTIONS
     * ==========================================
     */

    function loadTransaction(mode, transactionId) {
      let transactionRec;
      let transactionType; 

      if (mode === "invoice") {
        transactionRec = record.load({
          type: record.Type.INVOICE,
          id: transactionId,
          isDynamic: false,
        });
        transactionType = "Invoice";
      } else if (mode === "payment") {
        transactionRec = record.load({
          type: record.Type.CUSTOMER_PAYMENT,
          id: transactionId,
          isDynamic: false,
        });
        transactionType = "Customer Payment";
      } else if (mode === "creditmemo") {
        transactionRec = record.load({
          type: record.Type.CREDIT_MEMO,
          id: transactionId,
          isDynamic: false,
        });
        transactionType = "Credit Memo";
      } else if (mode === "depositapplication") {
        transactionRec = record.load({
          type: record.Type.DEPOSIT_APPLICATION,
          id: transactionId,
          isDynamic: false,
        });
        transactionType = "Deposit Application";
      } 
      else if (mode === "journalentry") {
        transactionRec = record.load({
          type: record.Type.JOURNAL_ENTRY,
          id: transactionId,
          isDynamic: false,
        });
        transactionType = "Journal Entry";
      } else {
        throw error.create({
          name: "INVALID_MODE",
          message: "Supported Modes : invoice, payment, credit memo, deposite application",
        });
      }
      return {
        transactionRec,
        transactionType,
        tranNumber: transactionRec.getValue({
          fieldId: "tranid",
        }),
        tranDate: transactionRec.getValue({
          fieldId: "trandate",
        }),
      };
    }

    /**
     * ==========================================
     * SALESFORCE OAUTH 2.0 Token Generation
     * ==========================================
     */

    function generateOAuthToken(config) {
      try {
        const requestBody =
          "grant_type=client_credentials" +
          "&client_id=" +
          encodeURIComponent(config.clientId) +
          "&client_secret=" +
          encodeURIComponent(config.clientSecret);
        const tokenResponse = https.post({
          url: config.tokenUrl,
          body: requestBody,
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
        });
        // OAuth Token Generation Log
        if (tokenResponse.code !== 200) {
          log.error({
            title: "OAUTH_Token_Generation_Error",
            details: tokenResponse.body,
          });
        }

        const responseJson = JSON.parse(tokenResponse.body);
        return responseJson;
      } catch (e) {
        throw error.create({
          name: "Salesforce_OAUTH_Token_ERROR",
          message: e.message,
        });
      }
    }

    /**
     * ==========================================
     * SALESFORCE OAUTH Token Validation
     * ==========================================
     */

    function validateToken(tokenResponse) {
      if (!tokenResponse || !tokenResponse.access_token) {
        throw error.create({
          name: "OAUTH_TOKEN_GENERATION_FAILED",
          message: JSON.stringify(tokenResponse),
        });
      }
    }

    /**
     * ==========================================
     * PAYLOAD BUILDERS
     * ==========================================
     */

    /**
     * ==========================================
     * BUILDING INVOICE PAYLOAD for Salesforce Dispatch Details
     * ==========================================
     */
    function buildInvoicePayload(invoiceRec) {
      let productList = [];

      let totalQty = 0;

      let freightCharges = 0;

      /**
       * ==========================================
       * SALES ORDER LOOKUP
       * ==========================================
       */

      let salesOrderId = invoiceRec.getValue({
        fieldId: "createdfrom",
      });

      let salesOrderTranId = "";

      let dispatchType = "Partial";

      if (salesOrderId) {
        let salesOrderRec = record.load({
          type: record.Type.SALES_ORDER,
          id: salesOrderId,
          isDynamic: false,
        });

        salesOrderTranId = salesOrderRec.getValue({
          fieldId: "tranid",
        });

        // Get Sales Order Status
        const soStatus = salesOrderRec.getValue({
          fieldId: "statusRef",
        });

        // Fully invoiced / closed SO
        if (
          soStatus === "fullyBilled" ||
          soStatus === "billed" ||
          soStatus === "closed"
        ) {
          dispatchType = "Full";
        }

        // SO status Audit log for Dispatch Type 
        /**
        log.audit({
          title: "SO Status Ref for Dispatch Type",
          details: soStatus,
        });
         */
      }

      const customerId = invoiceRec.getValue({
        fieldId: "entity",
      });

      const customerLookup = search.lookupFields({
        type: search.Type.CUSTOMER,
        id: customerId,
        columns: ["custentity_rst_internal_branch_amount_sf"],
      });

      const isInternalBranch =
        customerLookup.custentity_rst_internal_branch_amount_sf;

      
      

      /**
       * ==========================================
       * HEADER PAYLOAD
       * ==========================================
       */

      const payload = {
        Dispatch_Status__c: true,

        Consult_owner_replica__c: null,

        Dispatch__c: dispatchType,

        Client_ID__c: invoiceRec.getText({fieldId : "entity"}) || '',

        Product_Category__c: (getSalesforceProductCategory(invoiceRec) || invoiceRec.getText({fieldId: "class"})),

        Invoice_Number__c: invoiceRec.getValue({
          fieldId: "tranid",
        }),


        Invoice_Amount__c: (isInternalBranch)? 0 : parseFloat(
          invoiceRec.getValue({
            fieldId: "subtotal",
          }) || 0,
        ),

        // Invoice Date formate
        Invoice_Date__c:
          ("0" + (invoiceRec.getValue({ fieldId: "trandate" }).getMonth() + 1)).slice(-2) +
          "/" +
          ("0" + invoiceRec.getValue({ fieldId: "trandate" }).getDate()).slice(-2,) +
          "/" +  invoiceRec.getValue({ fieldId: "trandate" }).getFullYear(),

        Kanex_Warehouse__c: invoiceRec.getText({
          fieldId: "location",
        }),

        Transporter_Details__c: invoiceRec.getText({
          fieldId: "custbody_transporter_name",
        }),

        Freight__c: invoiceRec.getValue({
          fieldId: "custbody_rst_freight_sf",
        }),

        Booking__c: invoiceRec.getValue({
          fieldId: "custbody_tcp_kan_booking_at",
        }),

        LR_no__c: invoiceRec.getValue({
          fieldId: "custbody_tcp_kan_lr_number",
        }),

        Weight__c: invoiceRec.getValue({
          fieldId: "custbody_rst_weight_sf",
        }),

        Freight_Charges__c: 0,

        Product__c: "",

        Quantity__c: 0,

        TCS__c : (isInternalBranch)? 0 : parseFloat(invoiceRec.getValue({ fieldId: 'taxtotal24', }) || 0),

        Packing__c: invoiceRec.getValue({
          fieldId: "custbody_rst_packing_sf",
        }),

        No_of_Articles__c: invoiceRec.getValue({
          fieldId: "custbody_rst_no_articles_sf",
        }),

        Remark__c: invoiceRec.getValue({
          fieldId: "memo",
        }),

        CGST__c : parseFloat(invoiceRec.getValue({ fieldId: 'taxtotal5',}) || 0),
        IGST__c : parseFloat(invoiceRec.getValue({ fieldId: 'taxtotal4', }) || 0),
        SGST__c : parseFloat(invoiceRec.getValue({ fieldId: 'taxtotal6',}) || 0),
        Total_Tax__c : parseFloat(invoiceRec.getValue({ fieldId: 'taxtotal' }) || 0),

        // Static SalesOrder No.

        // Sales_Order_No__c: "32953",

           Sales_Order_No__c: salesOrderTranId
           ? salesOrderTranId.replace("SO#", "")
           : "",
      /**
       * ==========================================
       * Extra field for the Future Usage
       * ==========================================
       */
      // Description__c : "Text field 1",
      // Invoice_description__c : " Text field 2",
      Amount1__c :  parseFloat(invoiceRec.getValue({ fieldId: 'total',}) || 0),
      // Amount2__c : 12345500.43,
       Due_Date__c : 
       ("0" + (invoiceRec.getValue({ fieldId: "duedate" }).getMonth() + 1)).slice(-2) +
          "/" +
          ("0" + invoiceRec.getValue({ fieldId: "duedate" }).getDate()).slice(-2,) +
          "/" +  invoiceRec.getValue({ fieldId: "duedate" }).getFullYear(),      


        LineItems: [],
        Files: [],

      
      };

      /**
       * ==========================================
       * ITEM LOOP
       * ==========================================
       */

      const itemCount = invoiceRec.getLineCount({
        sublistId: "item",
      });

      for (let i = 0; i < itemCount; i++) {

        let itemId = invoiceRec.getSublistValue({
          sublistId: "item",
          fieldId: "item",
          line: i,
        });

        let itemName  = search.lookupFields({
        type: search.Type.ITEM,
        id: itemId,
        columns: ['itemid']
    });

      let itemCode = itemName.itemid;

      

        let itemText = invoiceRec.getSublistText({
          sublistId: "item",
          fieldId: "item",
          line: i,
        });

        let description = invoiceRec.getSublistValue({
          sublistId: "item",
          fieldId: "description",
          line: i,
        });

        let quantity = parseFloat(
          invoiceRec.getSublistValue({
            sublistId: "item",
            fieldId: "quantity",
            line: i,
          }) || 0,
        );

        let unitPrice = parseFloat(
          invoiceRec.getSublistValue({
            sublistId: "item",
            fieldId: "rate",
            line: i,
          }) || 0,
        );

        let grossAmount = parseFloat(
          invoiceRec.getSublistValue({
            sublistId: "item",
            fieldId: "grossamt",
            line: i,
          }) || 0,
        );

        // freight charge
        let amount = parseFloat(
          invoiceRec.getSublistValue({
            sublistId: "item",
            fieldId: "amount",
            line: i,
          }) || 0,
        );

        let taxAmount = parseFloat(
          invoiceRec.getSublistValue({
            sublistId: "item",
            fieldId: "taxamount",
            line: i,
          }) || 0,
        );

        /**
         * Freight Item Logic
         */

        if (itemText && itemText.toLowerCase().includes("freight")) {
          freightCharges += amount;
        }

        /**
         * Product Summary
         */

        productList.push(itemText);

        totalQty += quantity;

        /**
         * Salesforce Line Item
         */

        payload.LineItems.push({
          Description__c: description,

          Gross_Amount__c: grossAmount,

          Item_code__c : itemId,

          Item__c: itemCode,

          Quantity__c: quantity,

          Tax_Amount__c: taxAmount,

          Unit_Price__c: unitPrice,
        });
      }

      /**
       * ==========================================
       * HEADER SUMMARY VALUES
       * ==========================================
       */

      payload.Product__c = productList.join(", ");

      payload.Quantity__c = totalQty;

      payload.Freight_Charges__c = freightCharges;

        /**
         * ==========================================
         * ADD PDF ATTACHMENT
         * ==========================================
         */

        payload.Files = buildInvoiceAttachment(invoiceRec);

      return payload;
    }

          /**
           * ==========================================
           * BUILD INVOICE PDF ATTACHMENT
           * ==========================================
           */
          
          function buildInvoiceAttachment(invoiceRec) {
            const files = [];

            try {
              const pdfAlreadySent = invoiceRec.getValue({
                fieldId: "custbody_rst_invoice_sync_with_sf",
              });

              const invreUploadRequired = invoiceRec.getValue({
                fieldId: "custbody_rst_e_invoice_pdf_reupload_sf",
              });

              const lrreUploadRequired = invoiceRec.getValue({
                fieldId: "custbody_rst_lr_copy_pdf_reupload_sf",
              });

              const dscFileId = invoiceRec.getValue({
                fieldId: "custbody_rst_e_invoice_with_dsc_sf", // actual field id
              });

              const lrFiledId = invoiceRec.getValue({
                fieldId: "custbody_rst_lr_copy_pdf_sf", // actual field id
              });

              const sanitizedTranId = (
                invoiceRec.getValue({
                  fieldId: "tranid",
                }) || ""
              ).replace(/[<>:"/\\|?*]/g, "_");

              const MAX_FILE_SIZE = 3 * 1024 * 1024;

              /**
               * ==========================================
               * FIRST TIME SYNC
               * Upload all available files
               * ==========================================
               */
              if (!pdfAlreadySent) {
                if (dscFileId) {
                  pushFile(dscFileId, `INV_${sanitizedTranId}_dsc.pdf` , MAX_FILE_SIZE);
                }

                if (lrFiledId) {
                  pushFile(lrFiledId, `INV_${sanitizedTranId}_LR_copy.pdf`, MAX_FILE_SIZE);
                }

                return files;
              }

              /**
               * ==========================================
               * RE-SYNC LOGIC
               * ==========================================
               */

              // No checkbox selected
              if (!invreUploadRequired && !lrreUploadRequired) {
                log.audit({
                  title: "PDF_UPLOAD_SKIPPED",
                  details:
                    "Invoice PDF already synced and no pdf re-upload checkbox selected.",
                });

                return files;
              }

              // Invoice PDF Re-upload
              if (invreUploadRequired && dscFileId) {
                pushFile(dscFileId, `INV_${sanitizedTranId}_dsc.pdf` , MAX_FILE_SIZE);
              }

              // LR PDF Re-upload
              if (lrreUploadRequired && lrFiledId) {
                pushFile(lrFiledId, `INV_${sanitizedTranId}_LR_copy.pdf` , MAX_FILE_SIZE);
              }

              /**
                   * // if Digital Signature is enabled in future. It send the printable pdf
                  else {

                        pdfFile = render.transaction({
                          entityId: invoiceRec.id,
                          printMode: render.PrintMode.PDF
                      });

                      fileName = sanitizedTranId + "_dsc.pdf";

                  }
                    */
            } catch (e) {
              log.error({
                title: "INVOICE_PDF_ERROR",
                details: e,
              });
            }

            return files;

            /**
             * ==========================================
             * Helper Function for File Upload
             * ==========================================
             */
            function pushFile(fileId, fileName, MAX_FILE_SIZE) {
              
              const pdfFile = file.load({
                id: fileId,
              });

              if(!pdfFile){
                return;
              }

              
              if (pdfFile.size > MAX_FILE_SIZE) {
                log.emergency({
                  title: "PDF_SIZE_EXCEEDED",
                  details: fileName + " exceeds Salesforce 3MB file size limit.",
                });

                return;
              };

              files.push({
                FileName: fileName,
                ContentType: "application/pdf",
                Base64Data: pdfFile.getContents(),
              });
            }
          }

          /**
           * ==========================================
           * BUILD CLASS Business Vertical Table
           * ==========================================
           */
          function getSalesforceProductCategory(invoiceRec) {
            const CUT_OFF_DATE = new Date(2026, 9, 27); // 27-Oct-2026

            const tranDate = invoiceRec.getValue({
              fieldId: "trandate",
            });

            const invoiceDate = new Date(tranDate);

            const businessVertical = (
              invoiceRec.getText({
                fieldId: "class",
              }) || "").trim();
            // Date Validation
            // log.debug({
            //   title: "Date Validation for BV class",
            //   details: `Manual date: ${CUT_OFF_DATE} and Tran Date : ${invoiceDate}`
            // });

            /**
             * New Logic
             * Invoice after Cutoff Date
             */
            if (invoiceDate > CUT_OFF_DATE) {
              return businessVertical;
            }

            /**
             * Legacy Logic
             */
            const PRODUCT_CATEGORY_MAP = {
              "Ampoule Auto FE" : "Fire Extinguisher",
              "AVD" : "Fire Extinguisher",
              "CAFS" : "CAFS Vehicle",
              "Cartridge" : "Spare",
              "Empty Body": "Spare",
              "Factory Overhead": "Factory Overhead",
              "FINISHED GOOD": "Other Consumable",
              "Fire Extinguisher": "Fire Extinguisher",
              "Fire Extinguisher Export": "Export",
              "FSS" : "Local Flooding System",
              "Kitchen Suppression System": "Kitchen Suppression System",
              "KRPS" : "Kanex Room protection System",
              "LFS" : "Local Flooding System",
              "Nitrogen Filling Machine": "Machinery",
              "Office Overhead": "Office Overhead",
              "Other" : "Other",
              "Other Consumable": "Other Consumable",
              "Powder Filling Machine": "Machinery",
              "Refilling" : "Service",
              "SCRAP" : "Scrap",
              "SERVICE" : "Service",
              "SPARE" : "Service",
              "TFS" : "Total Flooding System",
              "Local Flooding System" : "Local Flooding System",
              "Kanex Room protection System" : "Kanex Room protection System",
              "Total Flooding System" : "Total Flooding System",
              "Machinery" : "Machinery",
              "Spare" : "Spare",
              "Service" : "Service",
              "Export" : "Export",
              "Scrap" : "Scrap",
              "Watermist Suppression System" : "Watermist Suppression System",
              "CAFS Vehicle" : "CAFS Vehicle",
            };

            // BS validation
            // log.debug({
            //   title: "BV Validation for BV class",
            //   details: `${PRODUCT_CATEGORY_MAP[businessVertical]} and ${businessVertical} `
            // });

            return PRODUCT_CATEGORY_MAP[businessVertical] || businessVertical;
          }
    /**
     * ===========================================================
     * LOAD PAYMENT TRANSACTION DETAILS
     * ===========================================================
     */

    function buildPaymentPayload(paymentRec) {
      const invoices = [];

      // Internal Brach/ Division should having null amount
      const customerId = paymentRec.getValue({
        fieldId: "customer",
      });

      const customerLookup = search.lookupFields({
        type: search.Type.CUSTOMER,
        id: customerId,
        columns: ["custentity_rst_internal_branch_amount_sf"],
      });

      const isInternalBranch =
        customerLookup.custentity_rst_internal_branch_amount_sf;
      /**
       * Payment Date Format MM/DD/YYYY
       */

      const paymentDate = paymentRec.getValue({
        fieldId: "trandate",
      });

      const customerPayment_internal_id = paymentRec.getValue({
        fieldId: "tranid",
      });

      const formattedDate =
        ("0" + (paymentDate.getMonth() + 1)).slice(-2) +
        "/" +
        ("0" + paymentDate.getDate()).slice(-2) +
        "/" +
        paymentDate.getFullYear();

        /**
       * Get Receipt Payment Type .i.e full or part 
       */

      const receiptAppliedAmount = parseFloat(paymentRec.getValue({ fieldId: 'applied' }) || 0 );
      const receiptUnappliedAmount = parseFloat(paymentRec.getValue({ fieldId: 'unapplied' }) || 0 );

       let receiptPaymentType = "Part";

        if (receiptUnappliedAmount == 0) {
            receiptPaymentType = "Full";
        }
      
        // status check
      // log.debug({
      //   title: "Salesforce Payment Status",
      //   details: receiptAppliedAmount + " []" + receiptUnappliedAmount + "[]" + receiptPaymentType,
      // })

      /**
       * Get Applied Invoice Data Only 
       */

      const applyCount = paymentRec.getLineCount({
        sublistId: "apply",
      });

      for (let i = 0; i < applyCount; i++) {
        const applied = paymentRec.getSublistValue({
          sublistId: "apply",
          fieldId: "apply",
          line: i,
        });

        if (!applied) {
          continue;
        }

        /**
         * ONLY INVOICE TRANSACTIONS
         */
        const tranType = paymentRec.getSublistValue({
          sublistId: "apply",
          fieldId: "trantype",
          line: i,
        });

        if (tranType !== "CustInvc") {
          continue;
        }

        const invoiceNumber = paymentRec.getSublistValue({
          sublistId: "apply",
          fieldId: "refnum",
          line: i,
        });

        const allocatedAmount  = parseFloat(
          paymentRec.getSublistValue({
            sublistId: "apply",
            fieldId: "amount",
            line: i,
          }),
        );

        const dueAmount = parseFloat(
          paymentRec.getSublistValue({
            sublistId: "apply",
            fieldId: "due",
            line: i,
          }),
        );

        // Payment Type check logic
        let paymentType = "Part";

        if (allocatedAmount === dueAmount) {
          paymentType = "Full";
        } else if (allocatedAmount  < dueAmount) {
          paymentType = "Part";
        } else if (allocatedAmount  > dueAmount) {
          paymentType = "Part";
        }

        invoices.push({
          Invoice_Number__c : invoiceNumber,
          Allocated_Amount__c: isInternalBranch ? 0 : allocatedAmount,
          Payment_Type__c: paymentType,
          
       

        });
      }

      return {
          NS_Internal_Id__c: customerPayment_internal_id,
          Amount: receiptAppliedAmount,
          Payment_Date: formattedDate,
          // Need to comment letter when disabled
          Payment_Type__c: receiptPaymentType,
          Payment_Received__c: true,
          Invoices : invoices,
        
      /**
       * ==========================================
       * Extra field for the Future Usage
       * ==========================================
       */
         //  Description__c : "Payment Text field 1",
         //  Pay_Description__c : "Payment Text field 1",
         //  Pay_Amount__c : 3043.57,
         //  Pay_Amount2__c : 96753.69,


      };
    }

    /**
     * ===========================================================
     * PAYLOAD CREDIT MEMO TRANSACTION DETAILS
     * ===========================================================
     */

    function buildCreditMemoPayload(creditMemoRec) {
        
        // Credit Memo Date
        
        const creditDate = creditMemoRec.getValue({
          fieldId: "trandate",
        });
        const formattedDate =
          ("0" + (creditDate.getMonth() + 1)).slice(-2) +
          "/" +
          ("0" + creditDate.getDate()).slice(-2) +
          "/" +
          creditDate.getFullYear();
        /**
         * Original Invoice
         */
        let invoiceNumber = "";
        const applyCount = creditMemoRec.getLineCount({
          sublistId: "apply",
        });
        for (let i = 0; i < applyCount; i++) {
          const applied = creditMemoRec.getSublistValue({
            sublistId: "apply",
            fieldId: "apply",
            line: i,
          });
          if (applied) {
            invoiceNumber = creditMemoRec.getSublistValue({
              sublistId: "apply",
              fieldId: "refnum",
              line: i,
            });
            break;
          }
        }
        /**
         * Salesforce Payload
         */
        return {
          Invoice_Number__c: invoiceNumber,
          Credit__c: creditMemoRec.getValue({
            fieldId: "tranid",
          }),
          Memo__c:
            creditMemoRec.getValue({
              fieldId: "memo",
            }) || "",
          Credit_date__c: formattedDate,
         
          Total__c: parseFloat(
            creditMemoRec.getValue({
              fieldId: "total",
            }) || 0,
          ),
          SubTotal__c: parseFloat(
            creditMemoRec.getValue({
              fieldId: "subtotal",
            }) || 0,
          ),
          TaxTotal__c: parseFloat(
            creditMemoRec.getValue({
              fieldId: "taxtotal",
            }) || 0,
          ),
          /**
           * GST currently same as Tax Total
           */
          GST__c: parseFloat(
            creditMemoRec.getValue({
              fieldId: "taxtotal4",
            }) || 0,
          ),
          /**
           * Customer
           */
          Customer__c: creditMemoRec.getText({
          fieldId: "entity"
            }),
          
          /**
           * To be populated from Credit Memo PO#
           */
          PO__c: creditMemoRec.getValue({
            fieldId: "otherrefnum",
          }),
        };
    }

     /**
     * ===========================================================
     * PAYLOAD DEPOSIT APPLICATION TRANSACTION DETAILS
     * ===========================================================
     */

    function buildDepositApplicationPayload(paymentRec) {
      const invoices = [];

      /**
       * Payment Date Format MM/DD/YYYY
       */

      const paymentDate = paymentRec.getValue({
        fieldId: "trandate",
      });

      const customerPayment_internal_id = paymentRec.getValue({
        fieldId: "tranid",
      });

      const formattedDate =
        ("0" + (paymentDate.getMonth() + 1)).slice(-2) +
        "/" +
        ("0" + paymentDate.getDate()).slice(-2) +
        "/" +
        paymentDate.getFullYear();

      const receiptAppliedAmount = parseFloat(paymentRec.getValue({ fieldId: 'applied' }) || 0 );
      const receiptUnappliedAmount = parseFloat(paymentRec.getValue({ fieldId: 'unapplied' }) || 0 );
      
      let receiptPaymentType = "Part";

        if (receiptUnappliedAmount == 0) {
            receiptPaymentType = "Full";
        }

        // status check
      // log.debug({
      //   title: "Salesforce Payment Status",
      //   details: receiptAppliedAmount + " []" + receiptUnappliedAmount + "[]" + receiptPaymentType,
      // })


      /**
       * Get Applied Invoice Only 
       */

      const applyCount = paymentRec.getLineCount({
        sublistId: "apply",
      });

      for (let i = 0; i < applyCount; i++) {
        const applied = paymentRec.getSublistValue({
          sublistId: "apply",
          fieldId: "apply",
          line: i,
        });

        if (!applied) {
          continue;
        }

        /**
         * ONLY INVOICE TRANSACTIONS
         */
        const tranType = paymentRec.getSublistValue({
          sublistId: "apply",
          fieldId: "trantype",
          line: i,
        });

        if (tranType !== "CustInvc") {
          continue;
        }

        const invoiceNumber = paymentRec.getSublistValue({
          sublistId: "apply",
          fieldId: "refnum",
          line: i,
        });

        const allocatedAmount = parseFloat(
          paymentRec.getSublistValue({
            sublistId: "apply",
            fieldId: "amount",
            line: i,
          }),
        );

        const dueAmount = parseFloat(
          paymentRec.getSublistValue({
            sublistId: "apply",
            fieldId: "due",
            line: i,
          }),
        );

        // Payment Type check logic
        let paymentType = "Advance";

        if (allocatedAmount === dueAmount) {
          paymentType = "Full";
        } 

        invoices.push({
          Invoice_Number__c: invoiceNumber,
          Allocated_Amount__c: allocatedAmount,
          Payment_Type__c: paymentType,
          
       

        });
      }

      return {
          NS_Internal_Id__c: customerPayment_internal_id,
          Amount: receiptAppliedAmount,
          Payment_Date: formattedDate,
          // Need to comment letter when disabled
          Payment_Type__c: receiptPaymentType,
          Payment_Received__c: true,
          Invoices : invoices,
        
      /**
       * ==========================================
       * Extra field for the Future Usage
       * ==========================================
       */
         //  Description__c : "Payment Text field 1",
         //  Pay_Description__c : "Payment Text field 1",
         //  Pay_Amount__c : 3043.57,
         //  Pay_Amount2__c : 96753.69,


      };
    }
     /**
     * ===========================================================
     * PAYLOAD Journal Entry TRANSACTION DETAILS
     * ===========================================================
     */
    function buildJournalEntryPayload(journalRec) {

      const invoices = [];
      // Payment Date Format MM/DD/YYYY

      const journalDate = journalRec.getValue({
        fieldId: "trandate",
      });

      const formattedDate =
        ("0" + (journalDate.getMonth() + 1)).slice(-2) +
        "/" +
        ("0" + journalDate.getDate()).slice(-2) +
        "/" +
        journalDate.getFullYear();

      
      const journalentry_internal_id = journalRec.getValue({
        fieldId: "tranid",
      });

      // extract last 3 digits of journal entry internal id before triming space for salesforce
      let isWriteOff = String(journalentry_internal_id || "")
        .trim()
        .toUpperCase()
        .endsWith("W/F");
      
       

      let totalAmount = 0;
      let paymentType;
      let writeOff = false;

      const lineCount = journalRec.getLineCount({
      sublistId: "line",
      });

      for (let i = 0; i < lineCount; i++) {
        
                
        const invoiceInternalId = journalRec.getSublistValue({
          sublistId: "line",
          fieldId: "custcol_invoiceno",
          line: i,
        });


          // find the COA account is w/f or round off
        const findwriteoff = journalRec.getSublistValue({
          sublistId: "line",
          fieldId: "account",
          line: i,
        }) || 0;

        if (Number(findwriteoff) == 414) {
          writeOff = true;
        };

        
        // Process only invoice-linked lines
        if (!invoiceInternalId) {
        
          continue;
        }

        let invoiceNumber =
          journalRec.getSublistText({
            sublistId: "line",
            fieldId: "custcol_invoiceno",
            line: i,
          });

        

        // Remove "Invoice #" prefix
        invoiceNumber = (invoiceNumber || "").replace("Invoice #", "").trim();
        
        totalAmount += parseFloat(journalRec.getSublistValue({
          sublistId: "line",
            fieldId: "totalamount",
            line: i,
          }) || 0,
        );
        const creditAmount = parseFloat(  // It means the customer paid less amount than invoice amount(100.20)  and paid only 100 to make round off  by customer side
          journalRec.getSublistValue({
            sublistId: "line",
            fieldId: "credit",
            line: i,
          }) || 0,
        );
        const debitAmount = parseFloat(   //  It means the customer paid amount is more than invoice amount(100.80) like extra 0.20 to make roundoff by customer side
          journalRec.getSublistValue({
            sublistId: "line",
            fieldId: "debit",
            line: i,
          }) || 0,
        );

        const allocatedAmount = (creditAmount)? creditAmount: debitAmount;

        // if credit amount is available then pay discription will be null
        if (creditAmount) {
           writeOff = false;
          isWriteOff = false;


        };

        /** Checking Payment status full or Part */


        const invoiceLookup = search.lookupFields({
          type: search.Type.INVOICE,
          id: invoiceInternalId,
          columns: ["amountremaining"],
        });

        const amountRemaining = Number(invoiceLookup.amountremaining || 0);

     
        paymentType = amountRemaining <= 0 ? "Full" : "Part";
        

        invoices.push({
          Invoice_Number__c: invoiceNumber,
          Allocated_Amount__c: allocatedAmount,
          Payment_Type__c: paymentType,
          

          
        });
      };

      // Journal Entry Payload
      return {
          NS_Internal_Id__c: journalentry_internal_id,
          Amount: totalAmount,
          Payment_Date: formattedDate,
          // Need to comment letter when disabled
          Payment_Type__c: paymentType,
          Payment_Received__c: true,
          Invoices : invoices,
        
      /**
       * ==========================================
       * Extra field for the Future Usage
       * ==========================================
       */
         //  Description__c : "Payment Text field 1",
          Pay_Description__c : (writeOff || isWriteOff) ? "Write Off" : "",
         //  Pay_Amount__c : 3043.57,
         //  Pay_Amount2__c : 96753.69,


      };

    }

    /**
     * ==========================================
     * SALESFORCE API EXECUTION
     * ==========================================
     */

    function executeSalesforceAPI(payload, accessToken, config) {
      

      const response = https.post({
        url: config,
        body: JSON.stringify(payload),
        headers: {
          Authorization: "Bearer " + accessToken,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      });

      return response;
    }

    /**
     * ==========================================
     * Update NETSUITE Record in Salesforce Related Data field
     * ==========================================
     */

    function updateSyncStatus(mode, transactionId, apiResponse) {
      if (!apiResponse.body) {
        throw error.create({
          name: "EMPTY_SF_API_RESPONSE",
          message: "Salesforce Response Body is Empty",
        });
        
      };

      const sfResponse = JSON.parse(apiResponse.body);
      const isSuccess = sfResponse.success === true;

      /**
       * ==========================================
       * INVOICE Salesforce Record Update
       * ==========================================
       */

      if (mode === "invoice") {
        const invoiceStatus = {
          message: sfResponse.message || "",
          success: isSuccess,
          operation: sfResponse.operation || "",
          lineItemCount: sfResponse.lineItemCount || 0,
        };
        record.submitFields({
          type: record.Type.INVOICE,
          id: transactionId,
          values: {
            custbody_rst_invoice_sync_with_sf: isSuccess,
            custbody_rst_invoice_status_salesforce: JSON.stringify(
              invoiceStatus,
              null,
              2,
            ),
            custbody_rst_po_process_owner_id_sf:
              sfResponse.poProcessOwnerId || "",
            custbody_rst_po_process_id_sf: sfResponse.poProcessId || "",
            custbody_rst_dispatch_detail_id_sf:
              sfResponse.dispatchDetailId || "",
            custbody_rst_e_invoice_pdf_reupload_sf: !isSuccess,
            custbody_rst_lr_copy_pdf_reupload_sf: !isSuccess,
          },
        });
      } else if (mode === "creditmemo") {
        /**
         * ==========================================
         * Credit Memo Salesforce Record Update
         * ==========================================
         */
        const creditMemoStatus = {
          message: sfResponse.message || "",
          success: isSuccess,
        };
        record.submitFields({
          type: record.Type.CREDIT_MEMO,
          id: transactionId,
          values: {
            custbody_rst_creditmemo_sync_with_sf: isSuccess,
            custbody_rst_creditmemo_sync_status_sf: JSON.stringify(
              creditMemoStatus,
              null,
              2,
            ),
            custbody_rst_dispatch_detail_id_sf:
              sfResponse.dispatchDetailId || "",
            
          },
        });
      }
    }

    /**
     * ==========================================
     *   REDIRECT BACK TO RECORD
     * ==========================================
     */

    function redirectTransaction(mode, transactionId, apiResponse) {
      const sfResponse = JSON.parse(apiResponse.body);
      const isSuccess = sfResponse.success === true;

      redirect.toRecord({
        type:
          mode === "invoice"
            ? record.Type.INVOICE
            : record.Type.CREDIT_MEMO,
        id: transactionId,
        parameters: {
          // Salesforce Screen Banner Confirmation
          sfsync: isSuccess,
        },
      });
    }

    /**
     * ==========================================
     * RECEIPT -> APPLIED INVOICE SYNC (shared helpers)
     * ==========================================
     */

    // Approximate governance one invoice sync can use (invoice + SO load,
    // lookups, PDF loads, HTTPS call, submitFields). Bulk sync stops before
    // the Suitelet runs out of its 1,000 units.
    const MIN_USAGE_PER_INVOICE = 150;

    /**
     * Returns the internal IDs of invoices applied on a Customer Payment.
     */
    function getAppliedInvoiceIds(paymentRec) {
      const ids = [];
      const lineCount = paymentRec.getLineCount({ sublistId: "apply" });

      for (let i = 0; i < lineCount; i++) {
        const applied = paymentRec.getSublistValue({
          sublistId: "apply",
          fieldId: "apply",
          line: i,
        });
        const tranType = paymentRec.getSublistValue({
          sublistId: "apply",
          fieldId: "trantype",
          line: i,
        });
        if (!applied || tranType !== "CustInvc") {
          continue;
        }
        const invoiceId = paymentRec.getSublistValue({
          sublistId: "apply",
          fieldId: "doc",
          line: i,
        });
        if (invoiceId && ids.indexOf(String(invoiceId)) === -1) {
          ids.push(String(invoiceId));
        }
      }
      return ids;
    }

    /**
     * Syncs ONE invoice with Salesforce and writes the result on the invoice.
     * Never throws: any failure is written to the invoice status field so the
     * Retry button / banner appears on the Invoice record.
     */
    function syncSingleInvoice(invoiceId, accessToken, config) {
      const result = { invoiceId: invoiceId, tranId: "", success: false, message: "" };

      try {
        const invoiceRec = record.load({
          type: record.Type.INVOICE,
          id: invoiceId,
          isDynamic: false,
        });
        result.tranId = invoiceRec.getValue({ fieldId: "tranid" }) || "";

        const invoicePayload = buildInvoicePayload(invoiceRec);

        const apiResponse = executeSalesforceAPI(
          invoicePayload,
          accessToken,
          config.invoiceApi,
        );

        if (apiResponse.code < 200 || apiResponse.code >= 300) {
          log.error({
            title: "Saleforce_API_RESPONSE_ERROR",
            details: {
              invoiceId: invoiceId,
              responseCode: apiResponse.code,
              responseBody: apiResponse.body,
            },
          });
        }

        // Writes sync checkbox / status / SF ids on the invoice
        updateSyncStatus("invoice", invoiceId, apiResponse);

        const sfResponse = JSON.parse(apiResponse.body);
        result.success = sfResponse.success === true;
        result.message = sfResponse.message || "";

        log.audit({
          title: "Invoice Synchronization with Salesforce Perform",
          details: `invoice having Internal ID = ${invoiceId} synced with Salesforce (success: ${result.success})`,
        });
      } catch (e) {
        result.success = false;
        result.message = (e && e.message) || String(e);

        log.error({
          title: "INVOICE_SYNC_ERROR",
          details: { invoiceId: invoiceId, error: result.message },
        });

        // Record the failure so the Retry button + warning banner show on the invoice
        try {
          record.submitFields({
            type: record.Type.INVOICE,
            id: invoiceId,
            values: {
              custbody_rst_invoice_sync_with_sf: false,
              custbody_rst_invoice_status_salesforce: JSON.stringify(
                { message: result.message, success: false },
                null,
                2,
              ),
            },
          });
        } catch (e2) {
          log.error({ title: "INVOICE_STATUS_WRITE_ERROR", details: e2 });
        }
      }

      return result;
    }

    /**
     * Syncs every applied invoice on a Customer Payment, then returns to the receipt.
     */
    function syncReceiptInvoices(paymentId, config) {
      const paymentRec = record.load({
        type: record.Type.CUSTOMER_PAYMENT,
        id: paymentId,
        isDynamic: false,
      });

      const invoiceIds = getAppliedInvoiceIds(paymentRec);

      if (!invoiceIds.length) {
        redirect.toRecord({
          type: record.Type.CUSTOMER_PAYMENT,
          id: paymentId,
          parameters: { sfinv: "none" },
        });
        return;
      }

      const tokenResponse = generateOAuthToken(config);
      validateToken(tokenResponse);

      const results = [];
      let skipped = 0;

      for (let i = 0; i < invoiceIds.length; i++) {
        if (runtime.getCurrentScript().getRemainingUsage() < MIN_USAGE_PER_INVOICE) {
          skipped = invoiceIds.length - i;
          log.audit({
            title: "RECEIPT_INVOICE_SYNC_USAGE_LIMIT",
            details: `Stopped with ${skipped} invoice(s) not synced on receipt ${paymentId}`,
          });
          break;
        }
        results.push(syncSingleInvoice(invoiceIds[i], tokenResponse.access_token, config));
      }

      const okCount = results.filter((r) => r.success).length;
      const failCount = results.length - okCount;

      log.audit({
        title: "Receipt Applied Invoices Synchronized with Salesforce",
        details: { paymentId: paymentId, results: results, skipped: skipped },
      });

      redirect.toRecord({
        type: record.Type.CUSTOMER_PAYMENT,
        id: paymentId,
        parameters: {
          sfinv: "bulk",
          sfinvok: okCount,
          sfinvfail: failCount,
          sfinvskip: skipped,
        },
      });
    }

    /**
     * ==========================================
     * ERROR HANDLER
     * ==========================================
     */

    function handleError(e) {
      log.error({
        title: "Salesforce Integration Error",
        details: e,
      });
      throw e;
    }

    /**
     * ==========================================
     * Main Entry Point
     * ==========================================
     */

    const onRequest = (context) => {
      try {
        // ClientScript Record Stored

        const request = context.request;

        const mode = request.parameters.mode;

        const transactionId = request.parameters.transactionid;

        // Set when an invoice sync is started from a Receipt's applied-invoice list
        const returnType = request.parameters.returntype;
        const returnId = request.parameters.returnid;
        const returnToReceipt = returnType === "customerpayment" && !!returnId;


        // Parameter Validation

        validateParameters(mode, transactionId);

        // Configuration - Fetching Deployment Parameter

        const config = getIntegrationConfig();

        //***************************************
        //Stop processing if integration disabled
        //***************************************

        if (!validateIntegrationEnabled(config.integrationEnabled)) {
          // Receipt-initiated invoice syncs go back to the receipt
          if (mode === "receiptinvoices" || returnToReceipt) {
            redirect.toRecord({
              type: record.Type.CUSTOMER_PAYMENT,
              id: mode === "receiptinvoices" ? transactionId : returnId,
              parameters: { sfsync: "disable" },
            });
            return;
          }

          redirect.toRecord({
            type:
              (mode === "invoice")
                ? record.Type.INVOICE
                : (mode === "payment")
                  ? record.Type.CUSTOMER_PAYMENT
                  : (mode === "creditmemo")
                    ? record.Type.CREDIT_MEMO
                    : (mode === "journalentry")
                      ? record.Type.JOURNAL_ENTRY
                      : record.Type.DEPOSIT_APPLICATION,
            id: transactionId,
            parameters: {
              // Salesforce Screen Banner Warning
              sfsync: "disable",
            },
          });

          return;
        }

        /**
         * ==========================================
         * RECEIPT: sync all applied invoices
         * ==========================================
         */
        if (mode === "receiptinvoices") {
          syncReceiptInvoices(transactionId, config);
          return;
        }

        /**
         * ==========================================
         * INVOICE: from the Invoice record OR from a Receipt's applied-invoice list
         * ==========================================
         */
        if (mode === "invoice") {
          const invoiceToken = generateOAuthToken(config);
          validateToken(invoiceToken);

          const result = syncSingleInvoice(
            transactionId,
            invoiceToken.access_token,
            config,
          );

          if (returnToReceipt) {
            redirect.toRecord({
              type: record.Type.CUSTOMER_PAYMENT,
              id: returnId,
              parameters: {
                sfinv: result.success ? "ok" : "fail",
                sfinvno: result.tranId,
              },
            });
          } else {
            redirect.toRecord({
              type: record.Type.INVOICE,
              id: transactionId,
              parameters: {
                // Salesforce Screen Banner Confirmation
                sfsync: result.success,
              },
            });
          }
          return;
        }

        // Transaction Loader
        const transactionData = loadTransaction(mode, transactionId);

        // OAuth Token Generation

        const tokenResponse = generateOAuthToken(config);

        // OAuth Token Validation

        validateToken(tokenResponse);

        // (Invoice mode is handled above via syncSingleInvoice)

        if (mode === "payment") {
          /**
           * ==========================================
           * BUILD PAYMENT PAYLOAD ARRAY
           * ==========================================
           */

          const paymentPayload = buildPaymentPayload(
            transactionData.transactionRec,
          );
          

          // No Invoice Applied
          if (!paymentPayload.Invoices || !paymentPayload.Invoices.length) {
            throw error.create({
              name: "NO_APPLIED_INVOICE_CUSTOMER_RECEIPT",
              message: "No applied Invoice found in Receipt.",
            });
          }

          
          let apiResponse;
          const paymentResults = [];
         

            try {
              apiResponse = executeSalesforceAPI(
                paymentPayload,
                tokenResponse.access_token,
                config.paymentApi,
              );
            } catch (e) {

              throw error.create({
                name: "SALESFORCE_PAYMENT_API_ERROR",
                message: e.message,
              });
            }



             /**
               * ==========================================
               *  Payment API Response Error
               * ==========================================
               */
            
            if (apiResponse.code < 200 || apiResponse.code >= 300) {

              log.error({
              title: "Salesforce_Payment_API__RESPONSE_ERROR",
              details: {
                responseCode: apiResponse.code,
                responseBody: JSON.parse(apiResponse.body),
              },
            });


            }; 

            const sfResponse = JSON.parse(apiResponse.body);
            const overallSuccess =  sfResponse.success === true;

          /** ==========================================
           * PROCESS CUSTOMER RECEIPT RESPONSE 
           * ==========================================
           */

            if (overallSuccess) {
            paymentResults.push({
              allocations : sfResponse.allocations || [],
              paymentOwnerId : sfResponse.paymentOwnerId,
              paymentName : sfResponse.paymentName,
              paymentId : sfResponse.paymentId,
              operation : sfResponse.operation,
              unallocatedAmount : sfResponse.unallocatedAmount,
              success : sfResponse.success,
              message : sfResponse.message,
            });

            } else {
               
            paymentResults.push({
              success : sfResponse.success,
              message : sfResponse.message,
            });
      
            };

  

          /**
           * ==========================================
           * UPDATE CUSTOMER PAYMENT
           * ==========================================
           */


          const dispatchDetailIds = (sfResponse.allocations || [])
            .filter((r) => r.dispatchDetailId)
            .map((r) => `${r.invoiceNumber} : ${r.dispatchDetailId}`)
            .join("\n");

          const paymentId = sfResponse.paymentOwnerId
            ? `Pay Owner ID ${sfResponse.paymentOwnerId} : Payment ID ${sfResponse.paymentId}`
            : "";

          record.submitFields({
            type: record.Type.CUSTOMER_PAYMENT,

            id: transactionId,

            values: {
              custbody_rst_payment_synced_with_sf: Boolean(overallSuccess),

              custbody_rst_payment_sync_status_sf: JSON.stringify(
                paymentResults,
                null,
                4,
              ),
              custbody_rst_dispatch_detail_id_sf: dispatchDetailIds || "",

              custbody_rst_payment_id_sf: paymentId || "",

              
            },
          });

          log.audit({
          title: "Payment Receipt Synchronized with Salesforce",
          details: `${mode} having Internal ID = ${transactionId} synced with Salesforce`,
        });

          /**
           * ==========================================
           * REDIRECT RECEIPT
           * ==========================================
           */
          redirect.toRecord({
            type: record.Type.CUSTOMER_PAYMENT,

            id: transactionId,

            parameters: {
              sfsync: overallSuccess ? "success" : "failed",
              
            },
          });

          return;
        } 
        
        else if (mode === "depositapplication") {
          /**
           * ========================== ================
           * BUILD Deposit Application(Advance) PAYLOAD ARRAY
           * ==========================================
           */

          const depositApplicationPayload = buildDepositApplicationPayload(
            transactionData.transactionRec,
          );

     

          // No Invoice Applied
          if (!depositApplicationPayload.Invoices || !depositApplicationPayload.Invoices.length) {
            throw error.create({
              name: "NO_APPLIED_INVOICE_IN_DEPOSIT_APPLICATION",
              message: "No applied Invoice found in Deposit Application.",
            });
          }

          
          let apiResponse;
          const depositApplicationResults = [];
        
            try {
              apiResponse = executeSalesforceAPI(
                depositApplicationPayload,
                tokenResponse.access_token,
                config.paymentApi,
              );
              } catch (e) {
                 throw error.create({
                name: "SALESFORCE_DEPOSIT_APPLICATION_API_ERROR",
                message: e.message,
                });
              }
              
              /**
               * ==========================================
               *  Payment API Response Error
               * ==========================================
               */
            
            if (apiResponse.code < 200 || apiResponse.code >= 300) {

              log.error({
              title: "SALESFORCE_DEPOSIT_APPLICATION_API__RESPONSE_ERROR",
              details: {
                responseCode: apiResponse.code,
                responseBody: JSON.parse(apiResponse.body),
              },
            });

            }; 

            const sfResponse = JSON.parse(apiResponse.body);
            const overallSuccess =  sfResponse.success === true;

            /** ==========================================
           * PROCESS CUSTOMER RECEIPT RESPONSE 
           * ==========================================
           */

            if (overallSuccess) {
            depositApplicationResults.push({
              allocations : sfResponse.allocations || [],
              paymentOwnerId : sfResponse.paymentOwnerId,
              paymentName : sfResponse.paymentName,
              paymentId : sfResponse.paymentId,
              operation : sfResponse.operation,
              unallocatedAmount : sfResponse.unallocatedAmount,
              success : sfResponse.success,
              message : sfResponse.message,
            });

            } else {
               
            depositApplicationResults.push({
              success : sfResponse.success,
              message : sfResponse.message,
            });
      
            }
          
          /**
           * ==========================================
           * UPDATE Deposit Application
           * ==========================================
           */


            const dispatchDetailIds = (sfResponse.allocations || [])
              .filter((r) => r.dispatchDetailId)
              .map((r) => `${r.invoiceNumber} : ${r.dispatchDetailId}`)
              .join("\n");

            const paymentId = sfResponse.paymentOwnerId
              ? `Pay Owner ID ${sfResponse.paymentOwnerId} : Payment ID ${sfResponse.paymentId}`
              : "";

            let saveId;
            try {
              const depRec = record.load({
                type: "depositapplication",

                id: transactionId,

                isDynamic: false,
              });

              depRec.setValue({
                fieldId: "custbody_rst_deposit_sync_with_sf",

                value: Boolean(overallSuccess),
              });

              depRec.setValue({
                fieldId: "custbody_rst_deposit_sync_status_sf",

                value: JSON.stringify(depositApplicationResults, null, 4),
              });

              depRec.setValue({
                fieldId: "custbody_rst_dispatch_detail_id_sf",

                value: dispatchDetailIds || "",
              });

              depRec.setValue({
                fieldId: "custbody_rst_payment_id_sf",

                value: paymentId || "",
              });

              saveId = depRec.save({
                enableSourcing: false,

                ignoreMandatoryFields: true,
              });
            } catch (e) {
              log.error({
                title: "DEPOSIT_SAVE_ERROR",

                details: e,
              });

              throw e;
            }

            log.audit({
              title: "Deposit Application Salesforce API Response Updated",

              details: saveId,
            });

            log.audit({
              title:
                "Deposit Application(Advance Payment) Synchronized with Salesforce",
              details: `${mode} having Internal ID = ${transactionId} synced with Salesforce`,
            });

            /**
           * ==========================================
           * REDIRECT Deposit Application
           * ==========================================
           */
          
          redirect.toRecord({
            type: record.Type.DEPOSIT_APPLICATION,

            id: transactionId,

            parameters: {
              sfsync: (overallSuccess) ? "success" : "failed",

            },
          });


          
          return;
        } 
        
        else if (mode === "journalentry") {
          /**
           * ========================== ================
           * BUILD Journal Entry PAYLOAD ARRAY
           * ==========================================
           */

          const journalEntryPayload = buildJournalEntryPayload(
            transactionData.transactionRec,
          );

          // payload check by print in the log
        //   log.error({
        //   title: "Journal Entry pay discription with Salesforce",
        //   details: journalEntryPayload,
        // });

          // No Invoice Applied
          if (!journalEntryPayload.Invoices || !journalEntryPayload.Invoices.length) {
            throw error.create({
              name: "NO_APPLIED_INVOICE_IN_JOURNAL_ENTRY",
              message: "No applied Invoice found in Journal Entry.",
            });
          }


            let apiResponse;
            const journalEntryResults = [];

            try {
              apiResponse = executeSalesforceAPI(
                journalEntryPayload,
                tokenResponse.access_token,
                config.paymentApi,
              );
            } catch (e) {

              throw error.create({
                name: "SALESFORCE_PAYMENT_API_ERROR",
                message: e.message,
              });
            }
               
               /**
               * ==========================================
               *  Journal API Response Error
               * ==========================================
               */
            
            if (apiResponse.code < 200 || apiResponse.code >= 300) {

              log.error({
              title: "Salesforce_Journal_API__RESPONSE_ERROR",
              details: {
                responseCode: apiResponse.code,
                responseBody: JSON.parse(apiResponse.body),
              },
            });


            }; 


              const sfResponse = JSON.parse(apiResponse.body);
              const overallSuccess =  sfResponse.success === true;

              /** ==========================================
           * PROCESS Journal Entry RESPONSE 
           * ==========================================
           */

            if (overallSuccess) {
            journalEntryResults.push({
              allocations : sfResponse.allocations || [],
              paymentOwnerId : sfResponse.paymentOwnerId,
              paymentName : sfResponse.paymentName,
              paymentId : sfResponse.paymentId,
              operation : sfResponse.operation,
              unallocatedAmount : sfResponse.unallocatedAmount,
              success : sfResponse.success,
              message : sfResponse.message,
            });

            } else {
               
            journalEntryResults.push({
              success : sfResponse.success,
              message : sfResponse.message,
            });
      
            };


          /**
           * ==========================================
           * UPDATE Journal Entry Salesforce Response field
           * ==========================================
           */

          
          const dispatchDetailIds = (sfResponse.allocations || [])
              .filter((r) => r.dispatchDetailId)
              .map((r) => `${r.invoiceNumber} : ${r.dispatchDetailId}`)
              .join("\n");

          const paymentId = sfResponse.paymentOwnerId
            ? `Pay Owner ID ${sfResponse.paymentOwnerId} : Payment ID ${sfResponse.paymentId}`
            : "";
          
          record.submitFields({
            type: record.Type.JOURNAL_ENTRY,
            id: transactionId,
            values: {
              custbody_rst_journal_sync_with_sf: Boolean(overallSuccess),
              custbody_rst_journal_sync_status_sf: JSON.stringify(journalEntryResults, null, 4),
            
              custbody_rst_dispatch_detail_id_sf:
                 dispatchDetailIds || "",

              custbody_rst_payment_id_sf:
                paymentId || "",
            },
          });

          log.audit({
          title: "Journal Entry Synchronized with Salesforce",
          details: `${mode} having Internal ID = ${transactionId} synced with Salesforce`,
        });
          

          /**
           * ==========================================
           * REDIRECT Journal Entry
           * ==========================================
           */

          redirect.toRecord({
            type: record.Type.JOURNAL_ENTRY,

            id: transactionId,

            parameters: {
              sfsync: overallSuccess ? "success" : "failed",
              
              
            },
          });

          return;
        }

        else if (mode === "creditmemo") {

          /**
           * ==========================================
           * BUILD Credit Memo PAYLOAD ARRAY
           * ==========================================
           */
          const creditmemoPayload = buildCreditMemoPayload(
            transactionData.transactionRec,
          );

          // Salesforce Invoice API Triggered with Data

          const apiResponse = executeSalesforceAPI(
            creditmemoPayload,
            tokenResponse.access_token,
            config.creditmemoApi,
          );

          // Salesforce API Response Validation

          if (apiResponse.code >= 300 && apiResponse.code < 500) {
            log.error({
              title: "Saleforce_API_RESPONSE_ERROR",
              details: {
                responseCode: apiResponse.code,
                responseBody: apiResponse.body,
                payload: creditmemoPayload,
              },
            });
          } else if (apiResponse.code >= 500) {
            log.error({
              title: "Saleforce_API_SERVER_SIDE_RESPONSE_ERROR",
              details: {
                responseCode: apiResponse.code,
                responseBody: apiResponse.body,
              },
            });
          }

          // Update NetSuite Salesforce Integration Status
          updateSyncStatus(mode, transactionId, apiResponse);

            log.audit({
          title: "Credit Memo Synchronized with Salesforce",
          details: `${mode} having Internal ID = ${transactionId} synced with Salesforce`,
        });

          // Redirect back to Origin Page

          redirectTransaction(mode, transactionId, apiResponse);

          return;
        }

        


      } catch (e) {
        handleError(e);
      }
    };

    return {
      onRequest: onRequest,
    };
  });