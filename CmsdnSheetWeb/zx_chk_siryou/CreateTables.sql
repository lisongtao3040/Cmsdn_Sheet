
USE [ZX_CHK]
GO
/****** Object:  Table [dbo].[m_check_method]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[m_check_method](
	[chk_kbn] [varchar](1) NOT NULL,
	[chk_kj_id] [varchar](40) NOT NULL,
	[chk_kj_name] [nvarchar](800) NOT NULL,
	[sign] [nvarchar](800) NULL,
	[chk_formula] [nvarchar](4000) NULL,
	[ins_user] [varchar](20) NULL,
	[ins_date] [datetime] NULL,
	[upd_user] [varchar](20) NULL,
	[upd_date] [datetime] NULL,
 CONSTRAINT [PK_m_check_method_1] PRIMARY KEY CLUSTERED 
(
	[chk_kbn] ASC,
	[chk_kj_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
/****** Object:  Table [dbo].[m_chk_plan_gnfm_junbi_test]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[m_chk_plan_gnfm_junbi_test](
	[jxs_name] [nvarchar](200) NULL,
	[line_cd] [varchar](20) NOT NULL,
	[gn_no] [varchar](30) NULL,
	[fzs] [varchar](20) NULL,
	[sakusei_date] [datetime] NOT NULL,
	[shunwei] [nvarchar](20) NOT NULL,
	[syouhin_cd] [varchar](20) NOT NULL,
	[suu] [varchar](20) NOT NULL,
	[xiangxian] [varchar](20) NOT NULL,
	[dd_no] [varchar](25) NULL,
	[ddx_no] [varchar](24) NULL,
	[h] [varchar](20) NULL,
	[w] [varchar](20) NULL,
	[dh] [varchar](20) NULL,
	[dw] [varchar](20) NULL,
	[sw] [varchar](20) NULL,
	[kw] [varchar](20) NULL,
	[lot_no] [varchar](20) NULL,
	[t_no] [varchar](20) NULL,
	[ins_user] [varchar](20) NULL,
	[ins_date] [datetime] NULL,
	[upd_user] [varchar](20) NULL,
	[upd_date] [datetime] NULL
) ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
/****** Object:  Table [dbo].[m_chk_plan_gnfm_new]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[m_chk_plan_gnfm_new](
	[make_no] [nvarchar](20) NOT NULL,
	[shunwei] [nvarchar](20) NOT NULL,
	[xingfan] [nvarchar](20) NOT NULL,
	[sakusei_date] [datetime] NOT NULL,
	[plan_sc_date] [datetime] NULL,
	[suu] [nvarchar](10) NULL,
	[ding_suu] [nvarchar](20) NULL,
	[zb_suu] [nvarchar](10) NULL,
	[hbsc] [nvarchar](20) NULL,
	[xiangxing] [nvarchar](20) NULL,
	[q_w] [nvarchar](100) NULL,
	[q_l] [nvarchar](100) NULL,
	[syouhin_cd] [nvarchar](20) NOT NULL,
	[shengchan_pj] [nvarchar](10) NULL,
	[y_w] [nvarchar](100) NULL,
	[y_l] [nvarchar](100) NULL,
	[dh] [nvarchar](100) NULL,
	[dw] [nvarchar](100) NULL,
	[h] [nvarchar](100) NULL,
	[w] [nvarchar](100) NULL,
	[l] [nvarchar](100) NULL,
	[line] [nvarchar](100) NULL,
	[line_no] [nvarchar](20) NULL,
	[t] [nvarchar](100) NULL,
	[mark] [nvarchar](200) NULL,
	[ins_user] [nvarchar](10) NULL,
	[ins_date] [datetime] NULL,
	[upd_user] [nvarchar](10) NULL,
	[upd_date] [datetime] NULL,
 CONSTRAINT [PK_m_chk_plan_gnfm_new] PRIMARY KEY CLUSTERED 
(
	[make_no] ASC,
	[shunwei] ASC,
	[xingfan] ASC,
	[sakusei_date] ASC,
	[syouhin_cd] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO
/****** Object:  Table [dbo].[m_chk_plan_gnfm_new_bk]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[m_chk_plan_gnfm_new_bk](
	[make_no] [nvarchar](20) NOT NULL,
	[shunwei] [nvarchar](20) NOT NULL,
	[xingfan] [nvarchar](20) NOT NULL,
	[sakusei_date] [datetime] NOT NULL,
	[suu] [nvarchar](10) NULL,
	[ding_suu] [nvarchar](10) NULL,
	[zb_suu] [nvarchar](10) NULL,
	[hbsc] [nvarchar](20) NULL,
	[xiangxing] [nvarchar](20) NULL,
	[q_w] [nvarchar](10) NULL,
	[q_l] [nvarchar](10) NULL,
	[syouhin_cd] [nvarchar](20) NOT NULL,
	[shengchan_pj] [nvarchar](10) NULL,
	[y_w] [nvarchar](10) NULL,
	[y_l] [nvarchar](10) NULL,
	[h] [nvarchar](10) NULL,
	[w] [nvarchar](10) NULL,
	[l] [nvarchar](10) NULL,
	[line] [nvarchar](100) NULL,
	[mark] [nvarchar](200) NULL,
	[ins_user] [nvarchar](10) NULL,
	[ins_date] [datetime] NULL,
	[upd_user] [nvarchar](10) NULL,
	[upd_date] [datetime] NULL
) ON [PRIMARY]

GO
/****** Object:  Table [dbo].[m_chk_plan_gnfm_new_junbi]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[m_chk_plan_gnfm_new_junbi](
	[make_no] [nvarchar](20) NOT NULL
) ON [PRIMARY]

GO
/****** Object:  Table [dbo].[m_line_kengen]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[m_line_kengen](
	[line_cd] [varchar](20) NOT NULL,
	[print_bar] [int] NULL,
 CONSTRAINT [PK_m_line_kengen] PRIMARY KEY CLUSTERED 
(
	[line_cd] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
/****** Object:  Table [dbo].[m_noChange]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[m_noChange](
	[zhixiangCD] [nvarchar](30) NOT NULL
) ON [PRIMARY]

GO
/****** Object:  Table [dbo].[m_picture]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[m_picture](
	[pic_id] [varchar](20) NOT NULL,
	[pic_name] [nvarchar](200) NULL,
	[line_cd] [varchar](10) NOT NULL,
	[pic_conn] [varbinary](max) NULL,
	[ins_user] [varchar](20) NULL,
	[ins_date] [datetime] NULL,
	[upd_user] [varchar](20) NULL,
	[upd_date] [datetime] NULL,
 CONSTRAINT [PK_m_picture] PRIMARY KEY CLUSTERED 
(
	[pic_id] ASC,
	[line_cd] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
/****** Object:  Table [dbo].[m_picture_chk]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[m_picture_chk](
	[chk_id] [varchar](20) NOT NULL,
	[idx] [int] IDENTITY(1,1) NOT NULL,
	[pic_conn] [varbinary](max) NULL,
	[upd_user] [varchar](20) NULL,
	[upd_date] [datetime] NULL,
	[ins_user] [varchar](20) NULL,
	[ins_date] [datetime] NULL,
 CONSTRAINT [PK_m_picture_chk] PRIMARY KEY CLUSTERED 
(
	[chk_id] ASC,
	[idx] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
/****** Object:  Table [dbo].[M_sizeCaculate]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[M_sizeCaculate](
	[xingfan] [nvarchar](35) NOT NULL,
	[sapxingfan] [nvarchar](35) NOT NULL,
	[sizeType] [nvarchar](35) NOT NULL,
	[caculateIndexNo] [int] NOT NULL,
	[caculateCondition] [nvarchar](50) NOT NULL,
	[CaculateFormlua] [nvarchar](50) NOT NULL,
	[updateDate] [datetime] NULL,
	[deleteFlag] [varchar](2) NULL,
 CONSTRAINT [PK_M_sizeCaculate] PRIMARY KEY CLUSTERED 
(
	[sapxingfan] ASC,
	[sizeType] ASC,
	[caculateIndexNo] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
/****** Object:  Table [dbo].[m_tecun]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[m_tecun](
	[xingfan] [nvarchar](50) NOT NULL,
 CONSTRAINT [PK_m_tecun] PRIMARY KEY CLUSTERED 
(
	[xingfan] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO
/****** Object:  Table [dbo].[m_templete]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[m_templete](
	[temp_id] [varchar](20) NOT NULL,
	[temp_name] [nvarchar](100) NULL,
	[line_cd] [nvarchar](100) NOT NULL,
	[no] [int] NOT NULL,
	[project_name] [nvarchar](100) NULL,
	[chk_name] [nvarchar](100) NULL,
	[describe] [nvarchar](100) NULL,
	[chk_machine_name] [nvarchar](100) NULL,
	[tool_cd] [varchar](40) NULL,
	[pic_id] [varchar](20) NULL,
	[input_kbn] [varchar](1) NULL,
	[kj_id] [varchar](40) NULL,
	[kj_0] [varchar](100) NULL,
	[kj_1] [varchar](100) NULL,
	[kj_2] [varchar](100) NULL,
	[chk_kaisuu] [int] NULL,
	[ins_user] [varchar](20) NULL,
	[ins_date] [datetime] NULL,
	[upd_user] [varchar](20) NULL,
	[upd_date] [datetime] NULL,
 CONSTRAINT [PK_m_templete] PRIMARY KEY CLUSTERED 
(
	[temp_id] ASC,
	[line_cd] ASC,
	[no] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
/****** Object:  Table [dbo].[m_tools]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[m_tools](
	[tool_cd] [varchar](40) NOT NULL,
	[tool_name] [nvarchar](40) NULL,
	[color] [varchar](40) NULL,
	[ins_user] [varchar](20) NULL,
	[ins_date] [datetime] NULL,
	[upd_user] [varchar](20) NULL,
	[upd_date] [datetime] NULL,
 CONSTRAINT [PK_m_tools_1] PRIMARY KEY CLUSTERED 
(
	[tool_cd] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
/****** Object:  Table [dbo].[m_user]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[m_user](
	[user_cd] [varchar](20) NOT NULL,
	[user_name] [nvarchar](20) NULL,
	[user_pass] [varchar](20) NULL,
	[line_cd] [varchar](20) NOT NULL,
	[ins_user] [varchar](20) NULL,
	[ins_date] [datetime] NULL,
	[upd_user] [varchar](20) NULL,
	[upd_date] [datetime] NULL,
 CONSTRAINT [PK_m_user] PRIMARY KEY CLUSTERED 
(
	[user_cd] ASC,
	[line_cd] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
/****** Object:  Table [dbo].[M_zhibanForChange]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[M_zhibanForChange](
	[chID] [int] IDENTITY(1,1) NOT NULL,
	[yezhe] [nvarchar](50) NULL,
	[zhibanCD] [nvarchar](50) NOT NULL,
	[W] [int] NOT NULL,
	[L] [int] NOT NULL,
	[T] [int] NULL,
	[sortID] [int] NULL,
	[deleteflag] [varchar](2) NOT NULL
) ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
/****** Object:  Table [dbo].[t_cd_temp_relation_new]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[t_cd_temp_relation_new](
	[kbn] [varchar](10) NOT NULL,
	[xingfan] [nvarchar](50) NOT NULL,
	[temp_id] [varchar](20) NOT NULL,
	[ins_user] [varchar](20) NULL,
	[ins_date] [datetime] NULL,
	[upd_user] [varchar](20) NULL,
	[upd_date] [datetime] NULL,
 CONSTRAINT [PK_t_cd_temp_relation_new_1] PRIMARY KEY CLUSTERED 
(
	[kbn] ASC,
	[xingfan] ASC,
	[temp_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
/****** Object:  Table [dbo].[t_check]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[t_check](
	[chk_id] [varchar](20) NOT NULL,
	[temp_id] [varchar](20) NOT NULL,
	[make_no] [nvarchar](20) NOT NULL,
	[shunwei] [nvarchar](20) NOT NULL,
	[xingfan] [nvarchar](20) NOT NULL,
	[sakusei_date] [datetime] NOT NULL,
	[plan_sc_date] [datetime] NULL,
	[suu] [nvarchar](10) NULL,
	[ding_suu] [nvarchar](10) NULL,
	[zb_suu] [nvarchar](10) NULL,
	[hbsc] [nvarchar](20) NULL,
	[xiangxing] [nvarchar](20) NULL,
	[q_w] [nvarchar](100) NULL,
	[q_l] [nvarchar](100) NULL,
	[syouhin_cd] [nvarchar](20) NOT NULL,
	[shengchan_pj] [nvarchar](10) NULL,
	[y_w] [nvarchar](100) NULL,
	[y_l] [nvarchar](100) NULL,
	[h] [nvarchar](100) NULL,
	[w] [nvarchar](100) NULL,
	[l] [nvarchar](100) NULL,
	[line] [nvarchar](100) NULL,
	[mark] [nvarchar](200) NULL,
	[t] [nvarchar](100) NULL,
	[chk_date] [date] NULL,
	[chk_sya_cd] [nvarchar](20) NULL,
	[chk_sya_name] [nvarchar](20) NULL,
	[status] [int] NULL,
	[result] [varchar](20) NULL,
	[chk_kaisuu] [int] NOT NULL,
	[ins_user] [varchar](20) NULL,
	[ins_date] [datetime] NULL,
	[upd_user] [varchar](20) NULL,
	[upd_date] [datetime] NULL,
 CONSTRAINT [PK_t_check] PRIMARY KEY CLUSTERED 
(
	[chk_id] ASC,
	[temp_id] ASC,
	[syouhin_cd] ASC,
	[make_no] ASC,
	[chk_kaisuu] ASC,
	[xingfan] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
/****** Object:  Table [dbo].[t_check_ms]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[t_check_ms](
	[chk_id] [nvarchar](50) NOT NULL,
	[make_no] [nvarchar](20) NOT NULL,
	[no] [int] NOT NULL,
	[project_name] [nvarchar](100) NULL,
	[chk_name] [nvarchar](100) NULL,
	[describe] [nvarchar](100) NULL,
	[chk_machine_name] [nvarchar](100) NULL,
	[tool_cd] [varchar](40) NULL,
	[pic_id] [varchar](20) NULL,
	[input_kbn] [varchar](1) NULL,
	[kj_id] [varchar](100) NULL,
	[kj_0] [varchar](100) NULL,
	[kj_1] [varchar](100) NULL,
	[kj_2] [varchar](100) NULL,
	[signw] [varchar](400) NULL,
	[signh] [varchar](400) NULL,
	[kaisuu] [int] NOT NULL,
	[in_1] [varchar](40) NULL,
	[result] [varchar](20) NULL,
	[mark] [varchar](400) NULL,
	[ins_user] [varchar](20) NULL,
	[ins_date] [datetime] NULL,
	[upd_user] [varchar](20) NULL,
	[upd_date] [datetime] NULL,
 CONSTRAINT [PK_t_check_ms] PRIMARY KEY CLUSTERED 
(
	[chk_id] ASC,
	[make_no] ASC,
	[no] ASC,
	[kaisuu] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
/****** Object:  Table [dbo].[t_check_plan]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[t_check_plan](
	[plan_no] [varchar](20) NOT NULL,
	[chk_no] [varchar](20) NOT NULL,
	[make_no] [varchar](20) NOT NULL,
	[code] [varchar](20) NOT NULL,
	[line_cd] [varchar](10) NOT NULL,
	[suu] [varchar](10) NULL,
	[yotei_chk_date] [datetime] NULL,
	[status] [varchar](1) NULL,
	[xiangxian] [nvarchar](20) NULL,
	[mark] [nvarchar](200) NULL,
	[shunwei] [nvarchar](100) NULL,
	[ddx_no] [nvarchar](25) NULL,
	[ins_user] [nvarchar](20) NULL,
	[ins_date] [datetime] NULL,
 CONSTRAINT [PK_t_check_plan] PRIMARY KEY CLUSTERED 
(
	[plan_no] ASC,
	[chk_no] ASC,
	[make_no] ASC,
	[code] ASC,
	[line_cd] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
/****** Object:  Table [dbo].[t_log]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[t_log](
	[ins_user] [varchar](20) NOT NULL,
	[ins_date] [datetime] NOT NULL,
	[idx] [int] IDENTITY(1,1) NOT NULL,
	[mark] [nvarchar](200) NULL,
	[method_name] [nvarchar](200) NULL,
	[param_values] [ntext] NULL,
 CONSTRAINT [PK_t_log] PRIMARY KEY CLUSTERED 
(
	[ins_user] ASC,
	[ins_date] ASC,
	[idx] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
/****** Object:  Table [dbo].[t_picture_bar]    Script Date: 2025/01/24 11:29:02 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
SET ANSI_PADDING ON
GO
CREATE TABLE [dbo].[t_picture_bar](
	[chk_id] [varchar](20) NOT NULL,
	[pic_kbn] [varchar](1) NOT NULL,
	[no] [int] NOT NULL,
	[pic_conn] [varbinary](max) NULL,
 CONSTRAINT [PK_t_picture_bar_1] PRIMARY KEY CLUSTERED 
(
	[chk_id] ASC,
	[pic_kbn] ASC,
	[no] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]

GO
SET ANSI_PADDING OFF
GO
SET ANSI_PADDING ON

GO
/****** Object:  Index [20220728_2]    Script Date: 2025/01/24 11:29:02 ******/
CREATE NONCLUSTERED INDEX [20220728_2] ON [dbo].[m_chk_plan_gnfm_new]
(
	[plan_sc_date] ASC
)
INCLUDE ( 	[make_no],
	[hbsc],
	[shengchan_pj]) WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
GO
SET ANSI_PADDING ON

GO
/****** Object:  Index [IX_m_chk_plan_gnfm_new]    Script Date: 2025/01/24 11:29:02 ******/
CREATE NONCLUSTERED INDEX [IX_m_chk_plan_gnfm_new] ON [dbo].[m_chk_plan_gnfm_new]
(
	[make_no] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
GO
SET ANSI_PADDING ON

GO
/****** Object:  Index [plan1]    Script Date: 2025/01/24 11:29:02 ******/
CREATE NONCLUSTERED INDEX [plan1] ON [dbo].[m_chk_plan_gnfm_new]
(
	[line_no] ASC,
	[plan_sc_date] ASC
)
INCLUDE ( 	[make_no],
	[hbsc],
	[shengchan_pj]) WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
GO
SET ANSI_PADDING ON

GO
/****** Object:  Index [IX_M_sizeCaculate]    Script Date: 2025/01/24 11:29:02 ******/
CREATE UNIQUE NONCLUSTERED INDEX [IX_M_sizeCaculate] ON [dbo].[M_sizeCaculate]
(
	[sapxingfan] ASC,
	[caculateIndexNo] ASC,
	[sizeType] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
GO
SET ANSI_PADDING ON

GO
/****** Object:  Index [IX_m_templete]    Script Date: 2025/01/24 11:29:02 ******/
CREATE NONCLUSTERED INDEX [IX_m_templete] ON [dbo].[m_templete]
(
	[temp_id] ASC,
	[project_name] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
GO
SET ANSI_PADDING ON

GO
/****** Object:  Index [20220922_3]    Script Date: 2025/01/24 11:29:02 ******/
CREATE NONCLUSTERED INDEX [20220922_3] ON [dbo].[t_cd_temp_relation_new]
(
	[xingfan] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
GO
SET ANSI_PADDING ON

GO
/****** Object:  Index [IX_t_cd_temp_relation_new]    Script Date: 2025/01/24 11:29:02 ******/
CREATE NONCLUSTERED INDEX [IX_t_cd_temp_relation_new] ON [dbo].[t_cd_temp_relation_new]
(
	[kbn] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
GO
SET ANSI_PADDING ON

GO
/****** Object:  Index [20220728_1]    Script Date: 2025/01/24 11:29:02 ******/
CREATE NONCLUSTERED INDEX [20220728_1] ON [dbo].[t_check]
(
	[result] ASC,
	[status] ASC
)
INCLUDE ( 	[chk_id],
	[xingfan],
	[w],
	[l]) WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
GO
SET ANSI_PADDING ON

GO
/****** Object:  Index [20220922_1]    Script Date: 2025/01/24 11:29:02 ******/
CREATE NONCLUSTERED INDEX [20220922_1] ON [dbo].[t_check]
(
	[make_no] ASC,
	[syouhin_cd] ASC
)
INCLUDE ( 	[chk_id],
	[temp_id],
	[shunwei],
	[sakusei_date],
	[chk_date],
	[chk_sya_name],
	[status],
	[result],
	[chk_kaisuu],
	[ins_date]) WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
GO
SET ANSI_PADDING ON

GO
/****** Object:  Index [202220922_2]    Script Date: 2025/01/24 11:29:02 ******/
CREATE NONCLUSTERED INDEX [202220922_2] ON [dbo].[t_check]
(
	[xingfan] ASC,
	[w] ASC,
	[l] ASC,
	[result] ASC,
	[status] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
GO
SET ANSI_PADDING ON

GO
/****** Object:  Index [20200508]    Script Date: 2025/01/24 11:29:02 ******/
CREATE NONCLUSTERED INDEX [20200508] ON [dbo].[t_check_plan]
(
	[code] ASC,
	[suu] ASC,
	[xiangxian] ASC
)
INCLUDE ( 	[chk_no],
	[make_no],
	[line_cd],
	[shunwei],
	[ddx_no]) WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
GO
ALTER TABLE [dbo].[m_line_kengen] ADD  CONSTRAINT [DF_m_line_kengen_print_bar]  DEFAULT ((0)) FOR [print_bar]
GO
USE [master]
GO
ALTER DATABASE [ZX_CHK] SET  READ_WRITE 
GO
